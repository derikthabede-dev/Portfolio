using Microsoft.Extensions.Options;

namespace Portfolio.Api.Storage;

/// <summary>Development storage: writes into wwwroot so the API serves the files itself.</summary>
public sealed class LocalFileStorage(IWebHostEnvironment env, IOptions<StorageOptions> options) : IFileStorage
{
    public async Task<string> SaveAsync(string path, Stream content, string contentType, string? cacheControl, CancellationToken ct)
    {
        var root = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        var fullPath = Path.GetFullPath(Path.Combine(root, path));
        if (!fullPath.StartsWith(Path.GetFullPath(root), StringComparison.Ordinal))
            throw new InvalidOperationException("Invalid storage path.");

        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
        await using var file = File.Create(fullPath);
        await content.CopyToAsync(file, ct);

        return $"{options.Value.LocalBaseUrl.TrimEnd('/')}/{path}";
    }
}