using System.Globalization;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using WhiteHorse.Api.Data;
using WhiteHorse.Api.Models;

namespace WhiteHorse.Api.Api;

public static class PublicApi
{
    public const int MaxSeatsPerBooking = 5;
    private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public static void MapPublicApi(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/events", ListEvents);
        api.MapGet("/events/{id:int}", GetEvent);
        api.MapGet("/sessions/{id:int}", GetSession);
        api.MapPost("/bookings", CreateBooking);
        api.MapGet("/bookings/{code}", GetBooking);
    }

    private static async Task<IResult> ListEvents(
        AppDbContext db,
        string? date,
        string? genre,
        string? ageRating,
        int? page,
        int? pageSize)
    {
        var query = db.Events.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(genre))
        {
            query = query.Where(e => e.Genre == genre);
        }

        if (!string.IsNullOrWhiteSpace(ageRating))
        {
            query = query.Where(e => e.AgeRating == ageRating);
        }

        if (!string.IsNullOrWhiteSpace(date) &&
            DateTime.TryParse(date, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsedDate))
        {
            var from = parsedDate.Date;
            var to = from.AddDays(1);
            query = query.Where(e => e.Sessions.Any(s => s.StartsAt >= from && s.StartsAt < to));
        }

        var matched = await query
            .Include(e => e.Venue)
            .Include(e => e.Sessions)
            .OrderBy(e => e.Id)
            .ToListAsync();

        var total = matched.Count;
        var currentPage = Math.Max(1, page ?? 1);
        var size = Math.Clamp(pageSize ?? 6, 1, 50);

        var items = matched
            .Skip((currentPage - 1) * size)
            .Take(size)
            .Select(e => new
            {
                id = e.Id,
                title = e.Title,
                description = e.Description,
                genre = e.Genre,
                durationMinutes = e.DurationMinutes,
                ageRating = e.AgeRating,
                posterUrl = e.PosterUrl,
                venue = new { name = e.Venue.Name, address = e.Venue.Address },
                nextSessionAt = e.Sessions.OrderBy(s => s.StartsAt).Select(s => (DateTime?)s.StartsAt).FirstOrDefault(),
                sessionsCount = e.Sessions.Count,
            })
            .ToList();

        var genres = await db.Events.AsNoTracking().Select(e => e.Genre).Distinct().OrderBy(g => g).ToListAsync();
        var ageRatings = await db.Events.AsNoTracking().Select(e => e.AgeRating).Distinct().OrderBy(a => a).ToListAsync();

        return Results.Ok(new
        {
            items,
            total,
            page = currentPage,
            pageSize = size,
            genres,
            ageRatings,
        });
    }

    private static async Task<IResult> GetEvent(AppDbContext db, int id)
    {
        var ev = await db.Events.AsNoTracking()
            .Include(e => e.Venue)
            .Include(e => e.Sessions)
            .ThenInclude(s => s.Hall)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev is null)
        {
            return Results.NotFound(new { message = "Мероприятие не найдено" });
        }

        var sessionIds = ev.Sessions.Select(s => s.Id).ToList();
        var occupied = await db.BookingSeats.AsNoTracking()
            .Where(bs => bs.IsActive && sessionIds.Contains(bs.SessionId))
            .GroupBy(bs => bs.SessionId)
            .Select(g => new { SessionId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.SessionId, x => x.Count);

        var hallIds = ev.Sessions.Select(s => s.HallId).Distinct().ToList();
        var seatCounts = await db.Seats.AsNoTracking()
            .Where(s => hallIds.Contains(s.HallId))
            .GroupBy(s => s.HallId)
            .Select(g => new { HallId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.HallId, x => x.Count);

        var sessions = ev.Sessions
            .OrderBy(s => s.StartsAt)
            .Select(s =>
            {
                var totalSeats = seatCounts.GetValueOrDefault(s.HallId);
                var busy = occupied.GetValueOrDefault(s.Id);

                return new
                {
                    id = s.Id,
                    startsAt = s.StartsAt,
                    hallName = s.Hall.Name,
                    seatsTotal = totalSeats,
                    seatsFree = Math.Max(0, totalSeats - busy),
                };
            })
            .ToList();

        return Results.Ok(new
        {
            id = ev.Id,
            title = ev.Title,
            description = ev.Description,
            genre = ev.Genre,
            durationMinutes = ev.DurationMinutes,
            ageRating = ev.AgeRating,
            posterUrl = ev.PosterUrl,
            venue = new { name = ev.Venue.Name, address = ev.Venue.Address },
            sessions,
        });
    }

    private static async Task<IResult> GetSession(AppDbContext db, int id)
    {
        var session = await db.Sessions.AsNoTracking()
            .Include(s => s.Event)
            .Include(s => s.Hall)
            .ThenInclude(h => h.Venue)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (session is null)
        {
            return Results.NotFound(new { message = "Сеанс не найден" });
        }

        var seats = await db.Seats.AsNoTracking()
            .Where(s => s.HallId == session.HallId)
            .OrderBy(s => s.Id)
            .ToListAsync();

        var booked = await db.BookingSeats.AsNoTracking()
            .Where(bs => bs.SessionId == session.Id && bs.IsActive)
            .Select(bs => bs.SeatCode)
            .ToListAsync();

        var bookedSet = booked.ToHashSet(StringComparer.OrdinalIgnoreCase);

        return Results.Ok(new
        {
            session = new
            {
                id = session.Id,
                startsAt = session.StartsAt,
                hallName = session.Hall.Name,
                @event = new
                {
                    id = session.Event.Id,
                    title = session.Event.Title,
                    genre = session.Event.Genre,
                    ageRating = session.Event.AgeRating,
                    durationMinutes = session.Event.DurationMinutes,
                },
                venue = new
                {
                    name = session.Hall.Venue.Name,
                    address = session.Hall.Venue.Address,
                },
            },
            seats = seats.Select(s => new
            {
                code = s.Code,
                label = s.Label,
                kind = s.Kind,
                tableNumber = s.TableNumber,
                seatNumber = s.SeatNumber,
                zoneName = s.ZoneName,
                category = s.Category,
                price = s.Price,
                status = bookedSet.Contains(s.Code) ? "booked" : "free",
            }),
            maxSeatsPerBooking = MaxSeatsPerBooking,
        });
    }

    private static async Task<IResult> CreateBooking(AppDbContext db, BookingRequest request)
    {
        var errors = new Dictionary<string, string>();
        var name = request.Name?.Trim() ?? string.Empty;
        var email = request.Email?.Trim() ?? string.Empty;
        var phone = request.Phone?.Trim() ?? string.Empty;
        var seatCodes = request.SeatCodes?.Select(code => code.Trim()).Where(code => code.Length > 0).ToList() ?? new List<string>();

        if (name.Length < 2)
        {
            errors["name"] = "Укажите имя — так мы поймём, кого ждать.";
        }

        if (!Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
        {
            errors["email"] = "Укажите корректный email.";
        }

        if (phone.Count(char.IsDigit) < 10)
        {
            errors["phone"] = "Укажите телефон: не меньше 10 цифр.";
        }

        if (request.SessionId is null)
        {
            errors["sessionId"] = "Не выбран сеанс.";
        }

        if (seatCodes.Count == 0)
        {
            errors["seats"] = "Выберите хотя бы одно место на карте.";
        }
        else if (seatCodes.Count > MaxSeatsPerBooking)
        {
            errors["seats"] = $"В одном бронировании можно выбрать не больше {MaxSeatsPerBooking} мест.";
        }
        else if (seatCodes.Distinct(StringComparer.OrdinalIgnoreCase).Count() != seatCodes.Count)
        {
            errors["seats"] = "Места в заявке повторяются.";
        }

        if (errors.Count > 0)
        {
            return Results.BadRequest(new { message = "Проверьте данные брони", errors });
        }

        var session = await db.Sessions
            .Include(s => s.Event)
            .Include(s => s.Hall)
            .ThenInclude(h => h.Venue)
            .FirstOrDefaultAsync(s => s.Id == request.SessionId);

        if (session is null)
        {
            return Results.NotFound(new { message = "Сеанс не найден" });
        }

        var hallSeats = await db.Seats
            .Where(s => s.HallId == session.HallId && seatCodes.Contains(s.Code))
            .ToListAsync();

        if (hallSeats.Count != seatCodes.Count)
        {
            return Results.BadRequest(new
            {
                message = "Некорректный набор мест",
                errors = new Dictionary<string, string> { ["seats"] = "Некоторые места не найдены в зале." },
            });
        }

        await using var transaction = await db.Database.BeginTransactionAsync();

        var conflicts = await db.BookingSeats
            .Where(bs => bs.SessionId == session.Id && bs.IsActive && seatCodes.Contains(bs.SeatCode))
            .Select(bs => bs.SeatCode)
            .ToListAsync();

        if (conflicts.Count > 0)
        {
            await transaction.RollbackAsync();
            return Results.Conflict(new
            {
                message = "Некоторые выбранные места уже заняты. Выберите другие места.",
                conflictingSeatCodes = conflicts,
            });
        }

        var booking = new Booking
        {
            SessionId = session.Id,
            CustomerName = name,
            Email = email,
            Phone = phone,
            Code = await GenerateBookingCodeAsync(db),
            CreatedAt = DateTime.UtcNow,
            Status = "active",
        };

        foreach (var code in seatCodes)
        {
            booking.Seats.Add(new BookingSeat
            {
                SessionId = session.Id,
                SeatCode = code,
                IsActive = true,
            });
        }

        db.Bookings.Add(booking);

        try
        {
            await db.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync();
            db.ChangeTracker.Clear();

            var latestConflicts = await db.BookingSeats
                .Where(bs => bs.SessionId == session.Id && bs.IsActive && seatCodes.Contains(bs.SeatCode))
                .Select(bs => bs.SeatCode)
                .ToListAsync();

            return Results.Conflict(new
            {
                message = "Некоторые выбранные места уже заняты. Выберите другие места.",
                conflictingSeatCodes = latestConflicts,
            });
        }

        return Results.Created($"/api/bookings/{booking.Code}", BuildBookingResponse(booking, session, hallSeats, seatCodes));
    }

    private static async Task<IResult> GetBooking(AppDbContext db, string code)
    {
        var booking = await db.Bookings.AsNoTracking()
            .Include(b => b.Seats)
            .Include(b => b.Session)
            .ThenInclude(s => s.Event)
            .Include(b => b.Session)
            .ThenInclude(s => s.Hall)
            .ThenInclude(h => h.Venue)
            .FirstOrDefaultAsync(b => b.Code == code);

        if (booking is null)
        {
            return Results.NotFound(new { message = "Бронь не найдена" });
        }

        var seatCodes = booking.Seats.Select(s => s.SeatCode).ToList();
        var hallSeats = await db.Seats.AsNoTracking()
            .Where(s => s.HallId == booking.Session.HallId && seatCodes.Contains(s.Code))
            .ToListAsync();

        return Results.Ok(BuildBookingResponse(booking, booking.Session, hallSeats, seatCodes));
    }

    private static object BuildBookingResponse(Booking booking, Session session, List<Seat> hallSeats, List<string> seatCodes)
    {
        var seatByCode = hallSeats.ToDictionary(s => s.Code, StringComparer.OrdinalIgnoreCase);

        return new
        {
            id = booking.Id,
            code = booking.Code,
            status = booking.Status,
            createdAt = booking.CreatedAt,
            cancelledAt = booking.CancelledAt,
            total = seatCodes.Sum(code => seatByCode.TryGetValue(code, out var seat) ? seat.Price : 0),
            customer = new
            {
                name = booking.CustomerName,
                email = booking.Email,
                phone = booking.Phone,
            },
            session = new
            {
                id = session.Id,
                startsAt = session.StartsAt,
                hallName = session.Hall.Name,
                @event = new
                {
                    id = session.Event.Id,
                    title = session.Event.Title,
                    genre = session.Event.Genre,
                    ageRating = session.Event.AgeRating,
                    durationMinutes = session.Event.DurationMinutes,
                },
                venue = new
                {
                    name = session.Hall.Venue.Name,
                    address = session.Hall.Venue.Address,
                },
            },
            seats = seatCodes.Select(code =>
            {
                var seat = seatByCode.GetValueOrDefault(code);
                return new
                {
                    code,
                    label = seat?.Label ?? code,
                    price = seat?.Price ?? 0,
                    category = seat?.Category ?? string.Empty,
                };
            }),
        };
    }

    private static async Task<string> GenerateBookingCodeAsync(AppDbContext db)
    {
        for (var attempt = 0; attempt < 20; attempt++)
        {
            var bytes = RandomNumberGenerator.GetBytes(6);
            var suffix = new string(bytes.Select(b => CodeAlphabet[b % CodeAlphabet.Length]).ToArray());
            var code = $"WH-{suffix}";

            if (!await db.Bookings.AnyAsync(b => b.Code == code))
            {
                return code;
            }
        }

        throw new InvalidOperationException("Не удалось сгенерировать уникальный код брони");
    }
}
