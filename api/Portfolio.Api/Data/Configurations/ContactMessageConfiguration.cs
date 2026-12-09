using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Api.Domain;

namespace Portfolio.Api.Data.Configurations;

internal sealed class ContactMessageConfiguration : IEntityTypeConfiguration<ContactMessage>
{
    public void Configure(EntityTypeBuilder<ContactMessage> message)
    {
        message.HasKey(m => m.Id);
        message.Property(m => m.Id).ValueGeneratedNever();
        message.Property(m => m.FirstName).HasMaxLength(Profile.NameMax).IsRequired();
        message.Property(m => m.Surname).HasMaxLength(Profile.NameMax).IsRequired();
        message.Property(m => m.Email).HasMaxLength(Profile.EmailMax).IsRequired();
        message.Property(m => m.Message).HasMaxLength(ContactMessage.MessageMax).IsRequired();
        message.HasIndex(m => m.SentAt);
    }
}