from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='userprofile',
            name='language',
            field=models.CharField(
                choices=[('fa', 'فارسی'), ('en', 'English')],
                default='fa',
                max_length=8,
            ),
        ),
    ]
