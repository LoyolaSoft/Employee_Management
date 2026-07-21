using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EmployeeMgmt.WebApi.Migrations
{
    /// <inheritdoc />
    public partial class AddFaceDescriptorToUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FaceDescriptor",
                table: "Users",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FaceDescriptor",
                table: "Users");
        }
    }
}
