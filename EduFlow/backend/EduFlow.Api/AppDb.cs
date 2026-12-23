using Microsoft.EntityFrameworkCore;

namespace EduFlow.Api;

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<Exam> Exams => Set<Exam>();
    public DbSet<Assignment> Assignments => Set<Assignment>();
    public DbSet<StudyPlan> StudyPlans => Set<StudyPlan>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<User>().HasIndex(u => u.Email).IsUnique();
        model.Entity<Course>().HasOne<User>().WithMany().HasForeignKey(c => c.UserId);

        // Deleting a course also deletes its exams, assignments and study plans.
        model.Entity<Exam>().HasOne<Course>().WithMany().HasForeignKey(e => e.CourseId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<Assignment>().HasOne<Course>().WithMany().HasForeignKey(a => a.CourseId).OnDelete(DeleteBehavior.Cascade);
        model.Entity<StudyPlan>().HasOne<Course>().WithMany().HasForeignKey(p => p.CourseId).OnDelete(DeleteBehavior.Cascade);
    }
}
