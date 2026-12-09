namespace Portfolio.Api.Features.Publishing;

/// <summary>
/// Endpoint filter for admin write endpoints: after a successful change,
/// re-publish the public snapshot automatically so the site is never stale.
/// </summary>
internal sealed class PublishSnapshotFilter(SnapshotPublisher publisher, ILogger<PublishSnapshotFilter> logger) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var result = await next(context);

        var inner = result is INestedHttpResult nested ? nested.Result : result;
        var failed = inner is IStatusCodeHttpResult { StatusCode: >= 400 };
        if (failed) return result;

        try
        {
            await publisher.PublishAsync(context.HttpContext.RequestAborted);
        }
        catch (Exception ex)
        {
            // The change itself is saved; the snapshot can be re-published from the admin bar.
            logger.LogError(ex, "Saving worked but publishing the snapshot failed.");
        }
        return result;
    }
}