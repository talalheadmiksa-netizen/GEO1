using FluentAssertions;
using Xunit;

namespace Najm.GeoLocator.FunctionTests;

public class SmokeTests
{
    [Fact]
    public void Placeholder_ShouldPass()
    {
        true.Should().BeTrue();
    }
}
