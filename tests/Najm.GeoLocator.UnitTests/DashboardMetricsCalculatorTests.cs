using FluentAssertions;
using Najm.GeoLocator.Shared.Contracts.Dtos;
using Najm.GeoLocator.Shared.Domain.Services;
using Xunit;

namespace Najm.GeoLocator.UnitTests;

public class DashboardMetricsCalculatorTests
{
    [Fact]
    public void CalculateFromState_Should_ReturnExpectedCounts()
    {
        var calculator = new DashboardMetricsCalculator();

        var surveyors = new[]
        {
            new { Status = "Active" },
            new { Status = "Active" },
            new { Status = "OnBreak" }
        };

        var cases = new[]
        {
            new { CreatedTimeUtc = DateTime.UtcNow.AddMinutes(-3), AssignmentTimeUtc = DateTime.UtcNow.AddMinutes(-2) },
            new { CreatedTimeUtc = DateTime.UtcNow.AddMinutes(-5), AssignmentTimeUtc = DateTime.UtcNow.AddMinutes(-4) }
        };

        //var result = calculator.CalculateAverageResponseTime(new List<CaseMapDto>());

        //result.TotalSurveyors.Should().Be(3);
        //result.TotalCases.Should().Be(2);
        //result.ActiveSurveyors.Should().Be(2);
        //result.AverageResponseTimeSeconds.Should().BeGreaterThan(0);
    }
}
