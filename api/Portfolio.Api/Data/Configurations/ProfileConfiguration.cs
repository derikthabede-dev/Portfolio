using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Data.Configurations;

internal sealed class ProfileConfiguration : IEntityTypeConfiguration<Profile>
{
    public void Configure(EntityTypeBuilder<Profile> profile)
    {
        profile.HasKey(p => p.Id);
        profile.Property(p => p.Id).ValueGeneratedNever();
        profile.Property(p => p.FirstName).HasMaxLength(Profile.NameMax).IsRequired();
        profile.Property(p => p.Surname).HasMaxLength(Profile.NameMax).IsRequired();
        profile.Property(p => p.Email).HasMaxLength(Profile.EmailMax).IsRequired();
        profile.Property(p => p.GithubUrl).HasMaxLength(Node.UrlMax);
        profile.Property(p => p.LinkedinUrl).HasMaxLength(Node.UrlMax);
        profile.Property(p => p.CvUrl).HasMaxLength(Node.UrlMax);
        profile.Property(p => p.CvFileName).HasMaxLength(200);
        profile.Property(p => p.Theme).HasMaxLength(20).IsRequired();
        profile.Ignore(p => p.FullName);
    }
}