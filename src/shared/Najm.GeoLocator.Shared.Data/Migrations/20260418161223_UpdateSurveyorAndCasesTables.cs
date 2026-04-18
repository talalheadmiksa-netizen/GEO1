using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Najm.GeoLocator.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class UpdateSurveyorAndCasesTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Surveyors_SurveyorId",
                table: "Cases");

            migrationBuilder.DropIndex(
                name: "IX_Cases_SurveyorId",
                table: "Cases");

            migrationBuilder.DropColumn(
                name: "SurveyorId",
                table: "Cases");

            migrationBuilder.AlterColumn<string>(
                name: "AssignedSurveyorId",
                table: "Cases",
                type: "nvarchar(450)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cases_AssignedSurveyorId",
                table: "Cases",
                column: "AssignedSurveyorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Surveyors_AssignedSurveyorId",
                table: "Cases",
                column: "AssignedSurveyorId",
                principalTable: "Surveyors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Surveyors_AssignedSurveyorId",
                table: "Cases");

            migrationBuilder.DropIndex(
                name: "IX_Cases_AssignedSurveyorId",
                table: "Cases");

            migrationBuilder.AlterColumn<string>(
                name: "AssignedSurveyorId",
                table: "Cases",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)",
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SurveyorId",
                table: "Cases",
                type: "nvarchar(450)",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cases_SurveyorId",
                table: "Cases",
                column: "SurveyorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Surveyors_SurveyorId",
                table: "Cases",
                column: "SurveyorId",
                principalTable: "Surveyors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
