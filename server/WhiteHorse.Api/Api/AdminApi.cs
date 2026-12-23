using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using WhiteHorse.Api.Data;
using WhiteHorse.Api.Models;
using WhiteHorse.Api.Services;

namespace WhiteHorse.Api.Api;

public static class AdminApi
{
    private const string Issuer = "whitehorse-api";
    private const string Audience = "whitehorse-admin";

    public static void MapAdminApi(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapPost("/admin/login", Login);

        var admin = api.MapGroup("/admin").RequireAuthorization();

        admin.MapGet("/events", GetEvents);
        admin.MapPost("/events", CreateEvent);
        admin.MapPut("/events/{id:int}", UpdateEvent);
        admin.MapDelete("/events/{id:int}", DeleteEvent);

        admin.MapPost("/events/{eventId:int}/sessions", CreateSession);
        admin.MapPut("/sessions/{id:int}", UpdateSession);
        admin.MapDelete("/sessions/{id:int}", DeleteSession);

        admin.MapGet("/venues", GetVenues);

        admin.MapGet("/bookings", GetBookings);
        admin.MapPost("/bookings/{id:int}/cancel", CancelBooking);
    }

    private static IResult Login(LoginRequest request, IConfiguration configuration)
    {
        var login = configuration["Admin:Login"] ?? "admin";
        var passwordHash = configuration["Admin:PasswordHash"] ?? string.Empty;
        var jwtKey = configuration["Admin:JwtKey"] ?? string.Empty;
        var lifetimeHours = int.TryParse(configuration["Admin:TokenLifetimeHours"], out var hours) ? hours : 8;

        var loginMatches = string.Equals(request.Login?.Trim(), login, StringComparison.OrdinalIgnoreCase);
        var passwordMatches = !string.IsNullOrEmpty(passwordHash) && PasswordHasher.Verify(request.Password ?? string.Empty, passwordHash);

        if (!loginMatches || !passwordMatches)
        {
            return Results.Unauthorized();
        }

        var claims = new[]
        {
            new Claim(ClaimTypes.Name, login),
            new Claim(ClaimTypes.Role, "admin"),
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            SecurityAlgorithms.HmacSha256);

        var expires = DateTime.UtcNow.AddHours(lifetimeHours);
        var token = new JwtSecurityToken(
            issuer: Issuer,
            audience: Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expires,
            signingCredentials: credentials);

        return Results.Ok(new
        {
            token = new JwtSecurityTokenHandler().WriteToken(token),
            login,
            expiresAt = expires,
        });
    }

    private static async Task<IResult> GetEvents(AppDbContext db)
    {
        var events = await db.Events.AsNoTracking()
            .Include(e => e.Venue)
            .Include(e => e.Sessions)
            .OrderBy(e => e.Id)
            .ToListAsync();

        return Results.Ok(events.Select(e => new
        {
            id = e.Id,
            title = e.Title,
            description = e.Description,
            genre = e.Genre,
            durationMinutes = e.DurationMinutes,
            ageRating = e.AgeRating,
            posterUrl = e.PosterUrl,
            venueId = e.VenueId,
            venue = new { id = e.Venue.Id, name = e.Venue.Name, address = e.Venue.Address },
            sessions = e.Sessions
                .OrderBy(s => s.StartsAt)
                .Select(s => new { id = s.Id, startsAt = s.StartsAt, hallId = s.HallId }),
            bookingsCount = e.Sessions.Sum(s => s.Bookings.Count),
        }));
    }

    private static Dictionary<string, string> ValidateEvent(EventRequest request)
    {
        var errors = new Dictionary<string, string>();

        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length < 2)
        {
            errors["title"] = "Укажите название мероприятия.";
        }

        if (string.IsNullOrWhiteSpace(request.Description))
        {
            errors["description"] = "Добавьте описание.";
        }

        if (string.IsNullOrWhiteSpace(request.Genre))
        {
            errors["genre"] = "Укажите жанр.";
        }

        if (request.DurationMinutes is null || request.DurationMinutes < 10)
        {
            errors["durationMinutes"] = "Продолжительность — не меньше 10 минут.";
        }

        if (string.IsNullOrWhiteSpace(request.AgeRating))
        {
            errors["ageRating"] = "Укажите возрастное ограничение.";
        }

        if (request.VenueId is null)
        {
            errors["venueId"] = "Выберите площадку.";
        }

        return errors;
    }

    private static async Task<IResult> CreateEvent(AppDbContext db, EventRequest request)
    {
        var errors = ValidateEvent(request);
        if (errors.Count > 0)
        {
            return Results.BadRequest(new { message = "Проверьте поля мероприятия", errors });
        }

        if (!await db.Venues.AnyAsync(v => v.Id == request.VenueId))
        {
            errors["venueId"] = "Площадка не найдена.";
            return Results.BadRequest(new { message = "Проверьте поля мероприятия", errors });
        }

        var ev = new Event
        {
            Title = request.Title!.Trim(),
            Description = request.Description!.Trim(),
            Genre = request.Genre!.Trim(),
            DurationMinutes = request.DurationMinutes!.Value,
            AgeRating = request.AgeRating!.Trim(),
            PosterUrl = string.IsNullOrWhiteSpace(request.PosterUrl) ? null : request.PosterUrl.Trim(),
            VenueId = request.VenueId!.Value,
            CreatedAt = DateTime.UtcNow,
        };

        db.Events.Add(ev);
        await db.SaveChangesAsync();

        return Results.Created($"/api/events/{ev.Id}", new { id = ev.Id });
    }

    private static async Task<IResult> UpdateEvent(AppDbContext db, int id, EventRequest request)
    {
        var ev = await db.Events.FirstOrDefaultAsync(e => e.Id == id);
        if (ev is null)
        {
            return Results.NotFound(new { message = "Мероприятие не найдено" });
        }

        var errors = ValidateEvent(request);
        if (errors.Count > 0)
        {
            return Results.BadRequest(new { message = "Проверьте поля мероприятия", errors });
        }

        if (!await db.Venues.AnyAsync(v => v.Id == request.VenueId))
        {
            errors["venueId"] = "Площадка не найдена.";
            return Results.BadRequest(new { message = "Проверьте поля мероприятия", errors });
        }

        ev.Title = request.Title!.Trim();
        ev.Description = request.Description!.Trim();
        ev.Genre = request.Genre!.Trim();
        ev.DurationMinutes = request.DurationMinutes!.Value;
        ev.AgeRating = request.AgeRating!.Trim();
        ev.PosterUrl = string.IsNullOrWhiteSpace(request.PosterUrl) ? null : request.PosterUrl.Trim();
        ev.VenueId = request.VenueId!.Value;

        await db.SaveChangesAsync();
        return Results.Ok(new { id = ev.Id });
    }

    private static async Task<IResult> DeleteEvent(AppDbContext db, int id)
    {
        var ev = await db.Events.FirstOrDefaultAsync(e => e.Id == id);
        if (ev is null)
        {
            return Results.NotFound(new { message = "Мероприятие не найдено" });
        }

        db.Events.Remove(ev);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> CreateSession(AppDbContext db, int eventId, SessionRequest request)
    {
        if (!await db.Events.AnyAsync(e => e.Id == eventId))
        {
            return Results.NotFound(new { message = "Мероприятие не найдено" });
        }

        if (request.StartsAt is null)
        {
            return Results.BadRequest(new { message = "Укажите дату и время сеанса" });
        }

        var hallId = request.HallId ?? await db.Halls.OrderBy(h => h.Id).Select(h => h.Id).FirstOrDefaultAsync();
        if (hallId == 0 || !await db.Halls.AnyAsync(h => h.Id == hallId))
        {
            return Results.BadRequest(new { message = "Зал не найден" });
        }

        var session = new Session
        {
            EventId = eventId,
            HallId = hallId,
            StartsAt = request.StartsAt.Value,
        };

        db.Sessions.Add(session);
        await db.SaveChangesAsync();

        return Results.Created($"/api/admin/sessions/{session.Id}", new
        {
            id = session.Id,
            eventId = session.EventId,
            hallId = session.HallId,
            startsAt = session.StartsAt,
        });
    }

    private static async Task<IResult> UpdateSession(AppDbContext db, int id, SessionRequest request)
    {
        var session = await db.Sessions.FirstOrDefaultAsync(s => s.Id == id);
        if (session is null)
        {
            return Results.NotFound(new { message = "Сеанс не найден" });
        }

        if (request.StartsAt is null)
        {
            return Results.BadRequest(new { message = "Укажите дату и время сеанса" });
        }

        session.StartsAt = request.StartsAt.Value;
        await db.SaveChangesAsync();

        return Results.Ok(new { id = session.Id, startsAt = session.StartsAt });
    }

    private static async Task<IResult> DeleteSession(AppDbContext db, int id)
    {
        var session = await db.Sessions.FirstOrDefaultAsync(s => s.Id == id);
        if (session is null)
        {
            return Results.NotFound(new { message = "Сеанс не найден" });
        }

        db.Sessions.Remove(session);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> GetVenues(AppDbContext db)
    {
        var venues = await db.Venues.AsNoTracking()
            .Include(v => v.Halls)
            .OrderBy(v => v.Id)
            .ToListAsync();

        return Results.Ok(venues.Select(v => new
        {
            id = v.Id,
            name = v.Name,
            address = v.Address,
            halls = v.Halls.Select(h => new { id = h.Id, name = h.Name }),
        }));
    }

    private static async Task<IResult> GetBookings(AppDbContext db, int? eventId, int? sessionId, string? date)
    {
        var query = db.Bookings.AsNoTracking()
            .Include(b => b.Seats)
            .Include(b => b.Session)
            .ThenInclude(s => s.Event)
            .AsQueryable();

        if (sessionId is not null)
        {
            query = query.Where(b => b.SessionId == sessionId);
        }
        else if (eventId is not null)
        {
            query = query.Where(b => b.Session.EventId == eventId);
        }

        if (!string.IsNullOrWhiteSpace(date) &&
            DateTime.TryParse(date, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsedDate))
        {
            var from = parsedDate.Date;
            var to = from.AddDays(1);
            query = query.Where(b => b.Session.StartsAt >= from && b.Session.StartsAt < to);
        }

        var bookings = await query.OrderByDescending(b => b.CreatedAt).ToListAsync();
        var allSeats = (await db.Seats.AsNoTracking().ToListAsync())
            .GroupBy(s => s.HallId)
            .ToDictionary(
                g => g.Key,
                g => g.ToDictionary(s => s.Code, s => new { s.Label, s.Price }, StringComparer.OrdinalIgnoreCase));

        var items = bookings.Select(b =>
        {
            var seatsMap = allSeats.TryGetValue(b.Session.HallId, out var map) ? map : null;
            var seats = b.Seats.Select(bs =>
            {
                var info = seatsMap is not null && seatsMap.TryGetValue(bs.SeatCode, out var value) ? value : null;
                return new
                {
                    code = bs.SeatCode,
                    label = info?.Label ?? bs.SeatCode,
                    price = info?.Price ?? 0,
                    isActive = bs.IsActive,
                };
            }).ToList();

            return new
            {
                id = b.Id,
                code = b.Code,
                status = b.Status,
                createdAt = b.CreatedAt,
                cancelledAt = b.CancelledAt,
                customerName = b.CustomerName,
                email = b.Email,
                phone = b.Phone,
                total = seats.Sum(s => s.price),
                sessionId = b.SessionId,
                startsAt = b.Session.StartsAt,
                eventId = b.Session.EventId,
                eventTitle = b.Session.Event.Title,
                seats,
            };
        }).ToList();

        return Results.Ok(items);
    }

    private static async Task<IResult> CancelBooking(AppDbContext db, int id)
    {
        var booking = await db.Bookings.Include(b => b.Seats).FirstOrDefaultAsync(b => b.Id == id);
        if (booking is null)
        {
            return Results.NotFound(new { message = "Бронь не найдена" });
        }

        if (booking.Status != "cancelled")
        {
            booking.Status = "cancelled";
            booking.CancelledAt = DateTime.UtcNow;
            foreach (var seat in booking.Seats)
            {
                seat.IsActive = false;
            }

            await db.SaveChangesAsync();
        }

        return Results.Ok(new
        {
            id = booking.Id,
            code = booking.Code,
            status = booking.Status,
            cancelledAt = booking.CancelledAt,
        });
    }
}
