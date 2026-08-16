from django.db import migrations

def populate_remaining(apps, schema_editor):
    NGORequest = apps.get_model('ngos', 'NGORequest')
    for req in NGORequest.objects.all():
        req.quantity_remaining = req.quantity_required - req.quantity_fulfilled
        req.save()

class Migration(migrations.Migration):

    dependencies = [
        ('ngos', '0003_ngorequest_item_ngorequest_quantity_fulfilled_and_more'),
    ]

    operations = [
        migrations.RunPython(populate_remaining),
    ]
