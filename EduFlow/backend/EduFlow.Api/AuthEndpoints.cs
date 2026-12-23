using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EduFlow.Api;

public static class AuthEndpoints
{
    public static int UserId(this ClaimsPrincipal principal) =>
        int.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public static IResult Error(string message) => Results.BadRequest(new { error = message });

    public static void MapAuth(this WebApplication app)
    {
        var hasher = new PasswordHasher<User>();

        app.MapPost("/api/auth/register", async (RegisterRequest request, AppDb db) =>
        {
            var firstName = request.FirstName?.Trim();
            var lastName = request.LastName?.Trim();
            var email = request.Email?.Trim().ToLowerInvariant();

            if (string.IsNullOrEmpty(firstName) || string.IsNullOrEmpty(lastName) ||
                string.IsNullOrEmpty(email) || string.IsNullOrEmpty(request.Password))
                return Error("Please fill in all required fields.");
            if (!email.Contains('@')) return Error("Please enter a valid email address.");
            if (request.Password.Length < 6) return Error("The password must have at least 6 characters.");
            if (await db.Users.AnyAsync(u => u.Email == email)) return Error("An account with this email already exists.");

            var user = new User { FirstName = firstName, LastName = lastName, Email = email };
            user.PasswordHash = hasher.HashPassword(user, request.Password);
            db.Users.Add(user);
            await db.SaveChangesAsync();
            return Results.Ok(new { user.Id });
        });

        app.MapPost("/api/auth/login", async (LoginRequest request, AppDb db, HttpContext http) =>
        {
            var email = request.Email?.Trim().ToLowerInvariant();
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

            if (user is null || string.IsNullOrEmpty(request.Password) ||
                hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
                return Error("Wrong email or password.");

            var identity = new ClaimsIdentity(
                new[] { new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()) },
                CookieAuthenticationDefaults.AuthenticationScheme);
            await http.SignInAsync(new ClaimsPrincipal(identity));
            return Results.Ok(new { user.Id });
        });

        app.MapPost("/api/auth/logout", async (HttpContext http) =>
        {
            await http.SignOutAsync();
            return Results.Ok(new { });
        });

        app.MapGet("/api/me", async (ClaimsPrincipal principal, AppDb db) =>
        {
            var user = await db.Users.FindAsync(principal.UserId());
            return user is null
                ? Results.Unauthorized()
                : Results.Ok(new { user.FirstName, user.LastName, user.Email });
        }).RequireAuthorization();

        app.MapPut("/api/me", async (ProfileRequest request, ClaimsPrincipal principal, AppDb db) =>
        {
            var user = await db.Users.FindAsync(principal.UserId());
            if (user is null) return Results.Unauthorized();
            if (string.IsNullOrWhiteSpace(request.FirstName) || string.IsNullOrWhiteSpace(request.LastName))
                return Error("First name and last name are required.");

            user.FirstName = request.FirstName.Trim();
            user.LastName = request.LastName.Trim();
            await db.SaveChangesAsync();
            return Results.Ok(new { user.FirstName, user.LastName, user.Email });
        }).RequireAuthorization();
    }
}
