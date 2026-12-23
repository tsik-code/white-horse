using WhiteHorse.Api.Models;

namespace WhiteHorse.Api.Data;

public static class SeedData
{
    private static readonly Dictionary<string, int> PriceByCategory = new()
    {
        ["blue"] = 1500,
        ["teal"] = 2500,
        ["green"] = 3350,
        ["red"] = 6350,
    };

    public static void EnsureSeeded(AppDbContext db)
    {
        if (db.Events.Any())
        {
            return;
        }

        var venue = new Venue
        {
            Name = "Арт-бар «Белая лошадь»",
            Address = "Волгоград, ул. Островского, 5",
        };
        db.Venues.Add(venue);
        db.SaveChanges();

        var hall = new Hall { Name = "Основной зал", VenueId = venue.Id };
        db.Halls.Add(hall);
        db.SaveChanges();

        SeedSeats(db, hall.Id);
        SeedEvents(db, venue.Id, hall.Id);
        SeedBookings(db);
    }

    private static void SeedSeats(AppDbContext db, int hallId)
    {
        var tables = new List<(int Id, double X, double Y, string Category, (double Dx, double Dy)[] Coords)>
        {
            (1, 215, 430, "blue", new[] { (-32.0, -34.0), (0.0, -34.0), (32.0, -34.0), (-32.0, 34.0), (0.0, 34.0), (32.0, 34.0) }),
            (2, 215, 235, "blue", new[] { (-22.0, -32.0), (22.0, -32.0), (-22.0, 32.0), (22.0, 32.0) }),
            (3, 215, 110, "blue", new[] { (-22.0, -32.0), (22.0, -32.0), (-22.0, 32.0), (22.0, 32.0) }),
            (4, 345, 110, "blue", new[] { (-22.0, -32.0), (22.0, -32.0), (-22.0, 32.0), (22.0, 32.0) }),
            (5, 345, 235, "blue", new[] { (-22.0, -32.0), (22.0, -32.0), (-22.0, 32.0), (22.0, 32.0) }),
            (6, 500, 110, "teal", new[] { (-28.0, -34.0), (0.0, -34.0), (28.0, -34.0), (-48.0, 0.0), (-28.0, 34.0), (28.0, 34.0) }),
            (7, 590, 110, "green", new[] { (0.0, -34.0), (0.0, 34.0) }),
            (8, 690, 110, "teal", new[] { (-45.0, -34.0), (-15.0, -34.0), (15.0, -34.0), (45.0, -34.0), (-45.0, 34.0), (-15.0, 34.0), (15.0, 34.0), (45.0, 34.0) }),
            (9, 815, 110, "teal", new[] { (-45.0, -34.0), (-15.0, -34.0), (15.0, -34.0), (45.0, -34.0), (-45.0, 34.0), (-15.0, 34.0), (15.0, 34.0), (45.0, 34.0) }),
            (10, 945, 110, "red", new[] { (-20.0, -32.0), (20.0, -32.0) }),
            (11, 945, 330, "teal", new[] { (-36.0, -30.0), (-36.0, 0.0), (-36.0, 30.0), (36.0, -30.0), (36.0, 0.0), (36.0, 30.0) }),
        };

        foreach (var table in tables)
        {
            var price = PriceByCategory[table.Category];

            for (var i = 0; i < table.Coords.Length; i++)
            {
                var (dx, dy) = table.Coords[i];
                db.Seats.Add(new Seat
                {
                    HallId = hallId,
                    Code = $"{table.Id}-{i + 1}",
                    Label = $"Стол {table.Id} · место {i + 1}",
                    Kind = "table",
                    TableNumber = table.Id,
                    SeatNumber = i + 1,
                    Category = table.Category,
                    Price = price,
                    X = table.X + dx,
                    Y = table.Y + dy,
                });
            }
        }

        var zones = new (string Code, string Name, string Category, double X, double Y)[]
        {
            ("zone-dance", "Танцпол", "blue", 655, 241),
            ("zone-meet", "Meet&Greet", "green", 655, 345),
            ("zone-backstage", "Backstage", "red", 655, 448),
        };

        foreach (var zone in zones)
        {
            db.Seats.Add(new Seat
            {
                HallId = hallId,
                Code = zone.Code,
                Label = zone.Name,
                Kind = "zone",
                ZoneName = zone.Name,
                Category = zone.Category,
                Price = PriceByCategory[zone.Category],
                X = zone.X,
                Y = zone.Y,
            });
        }

        db.SaveChanges();
    }

    private static void SeedEvents(AppDbContext db, int venueId, int hallId)
    {
        var events = new[]
        {
            new
            {
                Title = "Marina: акустика",
                Genre = "Концерт",
                AgeRating = "16+",
                DurationMinutes = 110,
                Description = "Акустическая программа певицы Marina: голос, гитара и любимые песни вблизи. Двери открываются в 18:00, начало — в 19:00. Столики у сцены и танцпол доступны для брони.",
                Sessions = new[] { new DateTime(2027, 1, 15, 19, 0, 0), new DateTime(2027, 4, 7, 18, 0, 0), new DateTime(2027, 4, 8, 19, 0, 0) },
            },
            new
            {
                Title = "Квартирник: песни под гитару",
                Genre = "Квартирник",
                AgeRating = "12+",
                DurationMinutes = 90,
                Description = "Тёплый вечер живых песен под гитару — те, что не играют по радио. Приходите слушать, петь вместе или просто пить чай у сцены.",
                Sessions = new[] { new DateTime(2027, 1, 22, 20, 0, 0), new DateTime(2027, 2, 5, 20, 0, 0) },
            },
            new
            {
                Title = "Выставка «Поле»",
                Genre = "Выставка",
                AgeRating = "6+",
                DurationMinutes = 60,
                Description = "Живопись и графика местных художников: работы висят прямо в зале, и каждую можно рассмотреть за бокалом. Разговор с авторами — в середине вечера.",
                Sessions = new[] { new DateTime(2027, 1, 25, 18, 0, 0), new DateTime(2027, 2, 10, 18, 0, 0) },
            },
            new
            {
                Title = "Воскресный джаз-джем",
                Genre = "Джаз",
                AgeRating = "18+",
                DurationMinutes = 180,
                Description = "Открытый джем-сейшн: на маленькую сцену выходит каждый, кто готов играть. Свинг, блюз и импровизация до самой ночи.",
                Sessions = new[] { new DateTime(2027, 1, 31, 19, 0, 0), new DateTime(2027, 2, 7, 19, 0, 0), new DateTime(2027, 3, 7, 19, 0, 0) },
            },
            new
            {
                Title = "Стендап: открытый микрофон",
                Genre = "Стендап",
                AgeRating = "18+",
                DurationMinutes = 100,
                Description = "Вечер коротких стендап-выступлений. Взрослый юмор без купюр — оставляйте детей дома, а столики у сцены занимайте заранее.",
                Sessions = new[] { new DateTime(2027, 2, 14, 20, 0, 0), new DateTime(2027, 3, 14, 20, 0, 0) },
            },
            new
            {
                Title = "Рок-вечер: Звёзды и The Jody's Boys",
                Genre = "Концерт",
                AgeRating = "16+",
                DurationMinutes = 150,
                Description = "Мощный рок-концерт с двумя группами. Открытие дверей в 18:00, начало в 19:00. Вход свободный по брони места.",
                Sessions = new[] { new DateTime(2027, 2, 20, 19, 0, 0), new DateTime(2027, 3, 20, 19, 0, 0) },
            },
        };

        foreach (var item in events)
        {
            var ev = new Event
            {
                Title = item.Title,
                Description = item.Description,
                Genre = item.Genre,
                DurationMinutes = item.DurationMinutes,
                AgeRating = item.AgeRating,
                VenueId = venueId,
                CreatedAt = DateTime.UtcNow,
            };

            foreach (var startsAt in item.Sessions)
            {
                ev.Sessions.Add(new Session { HallId = hallId, StartsAt = startsAt });
            }

            db.Events.Add(ev);
        }

        db.SaveChanges();
    }

    private static void SeedBookings(AppDbContext db)
    {
        var firstSession = db.Sessions.OrderBy(s => s.StartsAt).First();
        var now = DateTime.UtcNow;

        var sample = new (string Code, string Name, string Email, string Phone, double HoursAgo, string[] Seats)[]
        {
            ("WH-DEMO01", "Анна Смирнова", "anna@example.com", "+7 900 123-45-67", 6, new[] { "1-1", "3-1", "3-2" }),
            ("WH-DEMO02", "Игорь Петров", "igor@example.com", "+7 900 765-43-21", 3, new[] { "8-2", "8-3", "8-6" }),
            ("WH-DEMO03", "Мария Иванова", "maria@example.com", "+7 912 555-01-02", 1, new[] { "zone-dance" }),
        };

        foreach (var item in sample)
        {
            var booking = new Booking
            {
                SessionId = firstSession.Id,
                CustomerName = item.Name,
                Email = item.Email,
                Phone = item.Phone,
                Code = item.Code,
                CreatedAt = now.AddHours(-item.HoursAgo),
                Status = "active",
            };

            foreach (var seatCode in item.Seats)
            {
                booking.Seats.Add(new BookingSeat
                {
                    SessionId = firstSession.Id,
                    SeatCode = seatCode,
                    IsActive = true,
                });
            }

            db.Bookings.Add(booking);
        }

        db.SaveChanges();
    }
}
