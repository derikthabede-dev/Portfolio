namespace Portfolio.Api.Storage;

/// <summary>Stores public files (pictures, CV, snapshot) and returns their public URL.</summary>
public interface IFileStorage
{
    Task<string> SaveAsync(string path, Stream content, string contentType, string? cacheControl, CancellationToken ct);
}

public sealed class StorageOptions
{
    public const string Section = "Storage";

    /// <summary>"Local" (files in wwwroot, for development) or "Blob" (Azure Blob Storage).</summary>
    public string Mode { get; set; } = "Local";
    public string LocalBaseUrl { get; set; } = "http://localhost:5080";
    public string BlobConnectionString { get; set; } = "";
    public string BlobContainer { get; set; } = "public";
}