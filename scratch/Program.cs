using System;
using MySqlConnector;

class Program
{
    static void Main()
    {
        string connStr = "Server=127.0.0.1;Port=3307;Database=EmployeeMgmtDb;User=root;Password=root;";
        using var conn = new MySqlConnection(connStr);
        try
        {
            conn.Open();
            Console.WriteLine("Connection successful!");

            using (var cmd = new MySqlCommand("SELECT Id, ProjectId, Title, AssigneeId, ReporterId, Status FROM Tasks WHERE Id = '22f2fee0-f787-4371-9817-03fd1da6c206'", conn))
            using (var reader = cmd.ExecuteReader())
            {
                if (reader.Read())
                {
                    Console.WriteLine($"Task ID: {reader["Id"]}");
                    Console.WriteLine($"ProjectId: {reader["ProjectId"]}");
                    Console.WriteLine($"Title: {reader["Title"]}");
                    Console.WriteLine($"AssigneeId: {reader["AssigneeId"]}");
                    Console.WriteLine($"ReporterId: {reader["ReporterId"]}");
                    Console.WriteLine($"Status: {reader["Status"]}");
                }
                else
                {
                    Console.WriteLine("Task not found!");
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("Error: " + ex.Message);
        }
    }
}
