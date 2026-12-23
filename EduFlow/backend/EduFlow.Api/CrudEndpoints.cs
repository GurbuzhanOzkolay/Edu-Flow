using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

namespace EduFlow.Api;

public static class CrudEndpoints
{
    // Adds list, create, update and delete endpoints for one type of record.
    // Every query is filtered by the logged-in user.
    public static void MapCrud<T>(this WebApplication app, string route, Func<T, string?> validate)
        where T : class, IOwned
    {
        var group = app.MapGroup(route).RequireAuthorization();

        group.MapGet("/", async (ClaimsPrincipal principal, AppDb db) =>
        {
            var userId = principal.UserId();
            return await db.Set<T>().Where(x => EF.Property<int>(x, "UserId") == userId).ToListAsync();
        });

        group.MapPost("/", async (T item, ClaimsPrincipal principal, AppDb db) =>
        {
            item.Id = 0;
            item.UserId = principal.UserId();

            var error = validate(item) ?? await CheckCourse(item, db);
            if (error is not null) return AuthEndpoints.Error(error);

            db.Set<T>().Add(item);
            await db.SaveChangesAsync();
            return Results.Ok(item);
        });

        group.MapPut("/{id:int}", async (int id, T item, ClaimsPrincipal principal, AppDb db) =>
        {
            var existing = await db.Set<T>().FindAsync(id);
            if (existing is null || existing.UserId != principal.UserId()) return Results.NotFound();

            item.Id = id;
            item.UserId = existing.UserId;

            var error = validate(item) ?? await CheckCourse(item, db);
            if (error is not null) return AuthEndpoints.Error(error);

            db.Entry(existing).CurrentValues.SetValues(item);
            await db.SaveChangesAsync();
            return Results.Ok(existing);
        });

        group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal principal, AppDb db) =>
        {
            var existing = await db.Set<T>().FindAsync(id);
            if (existing is null || existing.UserId != principal.UserId()) return Results.NotFound();

            db.Set<T>().Remove(existing);
            await db.SaveChangesAsync();
            return Results.Ok(new { });
        });
    }

    // A record can only point to a course that belongs to the same user.
    private static async Task<string?> CheckCourse(IOwned item, AppDb db)
    {
        if (item is not ICourseItem courseItem) return null;

        var owned = await db.Courses.AnyAsync(c => c.Id == courseItem.CourseId && c.UserId == item.UserId);
        return owned ? null : "Please choose one of your courses.";
    }
}
