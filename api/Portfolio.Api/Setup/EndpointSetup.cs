using Portfolio.Api.Features.Auth;
using Portfolio.Api.Features.Contact;
using Portfolio.Api.Features.Graph;
using Portfolio.Api.Features.Media;
using Portfolio.Api.Features.Messages;
using Portfolio.Api.Features.Nodes;
using Portfolio.Api.Features.ProfileSettings;
using Portfolio.Api.Features.Publishing;

namespace Portfolio.Api.Setup;

/// <summary>
/// Route map:
///   Public:  GET /api/health · GET /api/graph · POST /api/contact · POST /api/auth/login
///   Admin:   /api/admin/... (login required) — graph, nodes, profile, theme, media, messages, publish
/// </summary>
internal static class EndpointSetup
{
    public static void MapPortfolioEndpoints(this WebApplication app)
    {
        app.MapGet("/api/health", () => TypedResults.Ok(new { status = "ok" })).WithTags("Public");

        var admin = app.MapGroup("/api/admin").RequireAuthorization().WithTags("Admin");

        // Writes that change what visitors see → re-publish the snapshot automatically.
        var publishing = admin.MapGroup("").AddEndpointFilter<PublishSnapshotFilter>();

        app.MapGraphEndpoints(admin);
        app.MapAuthEndpoints();
        app.MapContactEndpoints();

        publishing.MapNodeEndpoints();
        publishing.MapProfileEndpoints();
        admin.MapMediaEndpoints();
        admin.MapMessageEndpoints();
        admin.MapPublishEndpoints();
    }
}