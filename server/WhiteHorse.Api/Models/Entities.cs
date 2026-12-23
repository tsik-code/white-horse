namespace WhiteHorse.Api.Models;

public class Venue
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public ICollection<Hall> Halls { get; set; } = new List<Hall>();
    public ICollection<Event> Events { get; set; } = new List<Event>();
}

public class Hall
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int VenueId { get; set; }
    public Venue Venue { get; set; } = null!;
    public ICollection<Seat> Seats { get; set; } = new List<Seat>();
    public ICollection<Session> Sessions { get; set; } = new List<Session>();
}

public class Seat
{
    public int Id { get; set; }
    public int HallId { get; set; }
    public Hall Hall { get; set; } = null!;
    public string Code { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Kind { get; set; } = "table";
    public int? TableNumber { get; set; }
    public int? SeatNumber { get; set; }
    public string? ZoneName { get; set; }
    public string Category { get; set; } = string.Empty;
    public int Price { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
}

public class Event
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Genre { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string AgeRating { get; set; } = "16+";
    public string? PosterUrl { get; set; }
    public int VenueId { get; set; }
    public Venue Venue { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
    public ICollection<Session> Sessions { get; set; } = new List<Session>();
}

public class Session
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public Event Event { get; set; } = null!;
    public int HallId { get; set; }
    public Hall Hall { get; set; } = null!;
    public DateTime StartsAt { get; set; }
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}

public class Booking
{
    public int Id { get; set; }
    public int SessionId { get; set; }
    public Session Session { get; set; } = null!;
    public string CustomerName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string Status { get; set; } = "active";
    public DateTime? CancelledAt { get; set; }
    public ICollection<BookingSeat> Seats { get; set; } = new List<BookingSeat>();
}

public class BookingSeat
{
    public int Id { get; set; }
    public int BookingId { get; set; }
    public Booking Booking { get; set; } = null!;
    public int SessionId { get; set; }
    public string SeatCode { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}
