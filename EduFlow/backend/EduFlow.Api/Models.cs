namespace EduFlow.Api;

public interface IOwned
{
    int Id { get; set; }
    int UserId { get; set; }
}

public interface ICourseItem : IOwned
{
    int CourseId { get; set; }
}

public class User
{
    public int Id { get; set; }
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
}

public class Course : IOwned
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Name { get; set; } = "";
    public string Code { get; set; } = "";
    public string? Teacher { get; set; }
    public string? Description { get; set; }
}

public class Exam : ICourseItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int CourseId { get; set; }
    public string Name { get; set; } = "";
    public DateOnly Date { get; set; }
}

public class Assignment : ICourseItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int CourseId { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public DateOnly DueDate { get; set; }
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "To do";
}

public class StudyPlan : ICourseItem
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int CourseId { get; set; }
    public DateOnly Date { get; set; }
    public int Minutes { get; set; }
}

public record RegisterRequest(string? FirstName, string? LastName, string? Email, string? Password);
public record LoginRequest(string? Email, string? Password);
public record ProfileRequest(string? FirstName, string? LastName);
