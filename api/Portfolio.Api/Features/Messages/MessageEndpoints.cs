using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Features.Messages;

public sealed record MessageDto(Guid Id, string FirstName, string Surname, string Email, string Message, DateTimeOffset SentAt, bool IsRead)
{
    public static MessageDto From(ContactMessage m) => new(m.Id, m.FirstName, m.Surname, m.Email, m.Message, m.SentAt, m.IsRead);
}

/// <summary>The owner's inbox for "Contact me" messages (admin only).</summary>
internal static class MessageEndpoints
{
    public static void MapMessageEndpoints(this RouteGroupBuilder admin)
    {
        var messages = admin.MapGroup("/messages");
        messages.MapGet("", GetAll);
        messages.MapGet("/unread-count", UnreadCount);
        messages.MapPost("/mark-all-read", MarkAllRead);
        messages.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<Ok<List<MessageDto>>> GetAll(PortfolioDbContext db, CancellationToken ct)
    {
        var messages = await db.ContactMessages.AsNoTracking().OrderByDescending(m => m.SentAt).ToListAsync(ct);
        return TypedResults.Ok(messages.Select(MessageDto.From).ToList());
    }

    private static async Task<Ok<int>> UnreadCount(PortfolioDbContext db, CancellationToken ct) =>
        TypedResults.Ok(await db.ContactMessages.CountAsync(m => !m.IsRead, ct));

    private static async Task<NoContent> MarkAllRead(PortfolioDbContext db, CancellationToken ct)
    {
        await db.ContactMessages.Where(m => !m.IsRead).ExecuteUpdateAsync(s => s.SetProperty(m => m.IsRead, true), ct);
        return TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, NotFound>> Delete(Guid id, PortfolioDbContext db, CancellationToken ct)
    {
        var deleted = await db.ContactMessages.Where(m => m.Id == id).ExecuteDeleteAsync(ct);
        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }
}