from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_organization_membershipgrant_membership")]
    operations = [migrations.RenameModel("MembershipGrant", "MembershipEvent")]
