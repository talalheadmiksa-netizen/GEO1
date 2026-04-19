using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Najm.GeoLocator.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class SurveyorAndCasesTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Subzones_Zones_ZoneId",
                table: "Subzones");

            migrationBuilder.AlterColumn<int>(
                name: "ZoneId",
                table: "Subzones",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AlterColumn<bool>(
                name: "IsActive",
                table: "Subzones",
                type: "bit",
                nullable: false,
                defaultValue: false,
                oldClrType: typeof(bool),
                oldType: "bit",
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SurveyorId",
                table: "Cases",
                type: "nvarchar(450)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ReassignmentLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FromSurveyorId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ToSurveyorId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ReassignedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CaseId = table.Column<string>(type: "nvarchar(450)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReassignmentLogs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ReassignmentLogs_Cases_CaseId",
                        column: x => x.CaseId,
                        principalTable: "Cases",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Cases_SurveyorId",
                table: "Cases",
                column: "SurveyorId");

            migrationBuilder.CreateIndex(
                name: "IX_ReassignmentLogs_CaseId",
                table: "ReassignmentLogs",
                column: "CaseId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Surveyors_SurveyorId",
                table: "Cases",
                column: "SurveyorId",
                principalTable: "Surveyors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Subzones_Zones_ZoneId",
                table: "Subzones",
                column: "ZoneId",
                principalTable: "Zones",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Surveyors_SurveyorId",
                table: "Cases");

            migrationBuilder.DropForeignKey(
                name: "FK_Subzones_Zones_ZoneId",
                table: "Subzones");

            migrationBuilder.DropTable(
                name: "ReassignmentLogs");

            migrationBuilder.DropIndex(
                name: "IX_Cases_SurveyorId",
                table: "Cases");

            migrationBuilder.DropColumn(
                name: "SurveyorId",
                table: "Cases");

            migrationBuilder.AlterColumn<int>(
                name: "ZoneId",
                table: "Subzones",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AlterColumn<bool>(
                name: "IsActive",
                table: "Subzones",
                type: "bit",
                nullable: true,
                oldClrType: typeof(bool),
                oldType: "bit");

            migrationBuilder.AddForeignKey(
                name: "FK_Subzones_Zones_ZoneId",
                table: "Subzones",
                column: "ZoneId",
                principalTable: "Zones",
                principalColumn: "Id");
        }
    }
}
