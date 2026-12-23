namespace WhiteHorse.Api.Api;

public record BookingRequest(
    int? SessionId,
    List<string>? SeatCodes,
    string? Name,
    string? Email,
    string? Phone);

public record LoginRequest(string? Login, string? Password);

public record EventRequest(
    string? Title,
    string? Description,
    string? Genre,
    int? DurationMinutes,
    string? AgeRating,
    string? PosterUrl,
    int? VenueId);

public record SessionRequest(DateTime? StartsAt, int? HallId);
