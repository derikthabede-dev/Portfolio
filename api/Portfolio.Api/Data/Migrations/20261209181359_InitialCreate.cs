using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261209181359_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ContactMessages",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                FirstName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Surname = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Email = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                Message = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                SentAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                IsRead = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ContactMessages", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Nodes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                ParentId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                Type = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                Title = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Subtitle = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                Body = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                Tags = table.Column<string>(type: "nvarchar(max)", nullable: false),
                MediaUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                LinkUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                SortOrder = table.Column<int>(type: "int", nullable: false),
                IsPublished = table.Column<bool>(type: "bit", nullable: false),
                UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Nodes", x => x.Id);
                table.ForeignKey(
                    name: "FK_Nodes_Nodes_ParentId",
                    column: x => x.ParentId,
                    principalTable: "Nodes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Profiles",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false),
                FirstName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Surname = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Email = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                GithubUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                LinkedinUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                CvUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                CvFileName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                Theme = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Profiles", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ContactMessages_SentAt",
            table: "ContactMessages",
            column: "SentAt");

        migrationBuilder.CreateIndex(
            name: "IX_Nodes_ParentId_SortOrder",
            table: "Nodes",
            columns: new[] { "ParentId", "SortOrder" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ContactMessages");

        migrationBuilder.DropTable(
            name: "Nodes");

        migrationBuilder.DropTable(
            name: "Profiles");
    }
}
