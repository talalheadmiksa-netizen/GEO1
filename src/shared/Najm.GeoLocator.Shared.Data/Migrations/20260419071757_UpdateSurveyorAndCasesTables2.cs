using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Najm.GeoLocator.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class UpdateSurveyorAndCasesTables2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "CaseType",
                table: "Cases",
                type: "int",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.CreateIndex(
                name: "IX_Surveyors_CityId",
                table: "Surveyors",
                column: "CityId");

            migrationBuilder.CreateIndex(
                name: "IX_Surveyors_SubzoneId",
                table: "Surveyors",
                column: "SubzoneId");

            migrationBuilder.CreateIndex(
                name: "IX_Surveyors_ZoneId",
                table: "Surveyors",
                column: "ZoneId");

            migrationBuilder.CreateIndex(
                name: "IX_Cases_CityId",
                table: "Cases",
                column: "CityId");

            migrationBuilder.CreateIndex(
                name: "IX_Cases_SubzoneId",
                table: "Cases",
                column: "SubzoneId");

            migrationBuilder.CreateIndex(
                name: "IX_Cases_ZoneId",
                table: "Cases",
                column: "ZoneId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Cities_CityId",
                table: "Cases",
                column: "CityId",
                principalTable: "Cities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Subzones_SubzoneId",
                table: "Cases",
                column: "SubzoneId",
                principalTable: "Subzones",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Cases_Zones_ZoneId",
                table: "Cases",
                column: "ZoneId",
                principalTable: "Zones",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Surveyors_Cities_CityId",
                table: "Surveyors",
                column: "CityId",
                principalTable: "Cities",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Surveyors_Subzones_SubzoneId",
                table: "Surveyors",
                column: "SubzoneId",
                principalTable: "Subzones",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Surveyors_Zones_ZoneId",
                table: "Surveyors",
                column: "ZoneId",
                principalTable: "Zones",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Cities_CityId",
                table: "Cases");

            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Subzones_SubzoneId",
                table: "Cases");

            migrationBuilder.DropForeignKey(
                name: "FK_Cases_Zones_ZoneId",
                table: "Cases");

            migrationBuilder.DropForeignKey(
                name: "FK_Surveyors_Cities_CityId",
                table: "Surveyors");

            migrationBuilder.DropForeignKey(
                name: "FK_Surveyors_Subzones_SubzoneId",
                table: "Surveyors");

            migrationBuilder.DropForeignKey(
                name: "FK_Surveyors_Zones_ZoneId",
                table: "Surveyors");

            migrationBuilder.DropIndex(
                name: "IX_Surveyors_CityId",
                table: "Surveyors");

            migrationBuilder.DropIndex(
                name: "IX_Surveyors_SubzoneId",
                table: "Surveyors");

            migrationBuilder.DropIndex(
                name: "IX_Surveyors_ZoneId",
                table: "Surveyors");

            migrationBuilder.DropIndex(
                name: "IX_Cases_CityId",
                table: "Cases");

            migrationBuilder.DropIndex(
                name: "IX_Cases_SubzoneId",
                table: "Cases");

            migrationBuilder.DropIndex(
                name: "IX_Cases_ZoneId",
                table: "Cases");

            migrationBuilder.AlterColumn<string>(
                name: "CaseType",
                table: "Cases",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int");
        }
    }
}
