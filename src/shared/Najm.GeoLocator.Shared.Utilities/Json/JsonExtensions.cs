using System;
using System.Collections.Generic;
using System.Text;
using System.Text.Json;

namespace Najm.GeoLocator.Shared.Utilities.Json
{
    public static class JsonExtensions
    {
        public static JsonElement? GetPropertyCI(this JsonElement element, string name)
        {
            foreach (var prop in element.EnumerateObject())
            {
                if (string.Equals(prop.Name, name, StringComparison.OrdinalIgnoreCase))
                    return prop.Value;
            }
            return null;
        }
    }
}
