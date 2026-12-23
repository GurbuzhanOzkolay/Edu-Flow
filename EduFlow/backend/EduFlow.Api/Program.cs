using EduFlow.Api;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

var dbPath = Path.Combine(builder.Environment.ContentRootPath, "eduflow.db");
builder.Services.AddDbContext<AppDb>(options => options.UseSqlite($"Data Source={dbPath}"));

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.SameSite = SameSiteMode.Strict;
        // This is an API: answer with a status code instead of redirecting to a login page.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<AppDb>().Database.EnsureCreated();
}

// Serve the files in the /frontend folder of the repository.
var folder = new DirectoryInfo(AppContext.BaseDirectory);
while (folder is not null && !File.Exists(Path.Combine(folder.FullName, "frontend", "index.html")))
    folder = folder.Parent;

if (folder is not null)
{
    var files = new PhysicalFileProvider(Path.Combine(folder.FullName, "frontend"));
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = files });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = files });
}

app.UseAuthentication();
app.UseAuthorization();

app.MapAuth();

app.MapCrud<Course>("/api/courses", c =>
    string.IsNullOrWhiteSpace(c.Name) || string.IsNullOrWhiteSpace(c.Code)
        ? "Course name and code are required." : null);

app.MapCrud<Exam>("/api/exams", e =>
    string.IsNullOrWhiteSpace(e.Name) || e.Date == default
        ? "Exam name and date are required." : null);

app.MapCrud<Assignment>("/api/assignments", a =>
    string.IsNullOrWhiteSpace(a.Title) || a.DueDate == default
        ? "Assignment name and due date are required." : null);

app.MapCrud<StudyPlan>("/api/plans", p =>
    p.Date == default || p.Minutes < 1 || p.Minutes > 1440
        ? "A date and a duration between 1 and 1440 minutes are required." : null);

app.Run();
