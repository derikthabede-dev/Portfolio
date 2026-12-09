using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace Portfolio.Api.Storage;

/// <summary>Production storage: Azure Blob Storage container with public read access.</summary>
public sealed class BlobFileStorage(BlobContainerClient container) : IFileStorage
{
    public async Task<string> SaveAsync(string path, Stream content, string contentType, string? cacheControl, CancellationToken ct)
    {
        var blob = container.GetBlobClient(path);
        await blob.UploadAsync(content, new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders { ContentType = contentType, CacheControl = cacheControl }
        }, ct);
        return blob.Uri.ToString();
    }
}