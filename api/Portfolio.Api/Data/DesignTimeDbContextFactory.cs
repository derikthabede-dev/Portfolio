using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Portfolio.Api.Data;

/// <summary>
/// Used only by the "dotnet ef" tools (migrations). It lets EF create the
/// DbContext without starting the whole API, so no secrets are needed.
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<PortfolioDbContext>
{
    private const string LocalConnection =
        "Server=(localdb)\\MSSQLLocalDB;Database=DtPortfolio;Trusted_Connection=True;TrustServerCertificate=True";

    public PortfolioDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>()
            .UseSqlServer(LocalConnection)
            .Options;
        return new PortfolioDbContext(options);
    }
}