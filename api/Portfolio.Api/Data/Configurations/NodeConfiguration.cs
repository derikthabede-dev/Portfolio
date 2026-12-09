using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Data.Configurations;

internal sealed class NodeConfiguration : IEntityTypeConfiguration<Node>
{
    public void Configure(EntityTypeBuilder<Node> node)
    {
        node.HasKey(n => n.Id);
        node.Property(n => n.Id).ValueGeneratedNever();

        node.Property(n => n.Type).HasConversion<string>().HasMaxLength(16);
        node.Property(n => n.Title).HasMaxLength(Node.TitleMax).IsRequired();
        node.Property(n => n.Subtitle).HasMaxLength(Node.SubtitleMax);
        node.Property(n => n.Body).HasMaxLength(Node.BodyMax);
        node.Property(n => n.MediaUrl).HasMaxLength(Node.UrlMax);
        node.Property(n => n.LinkUrl).HasMaxLength(Node.UrlMax);
        node.Property(n => n.Tags); // stored as a JSON array column (EF primitive collection)
        node.Ignore(n => n.IsRoot);

        // Self-reference. SQL Server does not allow cascading deletes on a
        // self-referencing key, so sub-trees are deleted in code (see NodeEndpoints).
        node.HasOne<Node>()
            .WithMany()
            .HasForeignKey(n => n.ParentId)
            .OnDelete(DeleteBehavior.Restrict);

        node.HasIndex(n => new { n.ParentId, n.SortOrder });
    }
}