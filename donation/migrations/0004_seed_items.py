from django.db import migrations

def seed_items(apps, schema_editor):
    Item = apps.get_model('donation', 'Item')
    
    catalog_items = [
        # Clothing
        ("Shirt", "Clothing"),
        ("T-Shirt", "Clothing"),
        ("Pants", "Clothing"),
        ("Jeans", "Clothing"),
        ("Dress", "Clothing"),
        ("Jacket", "Clothing"),
        ("Sweater", "Clothing"),
        ("Coat", "Clothing"),
        ("Blanket", "Clothing"),
        
        # Education
        ("Book", "Education"),
        ("Notebook", "Education"),
        ("Textbook", "Education"),
        ("Pen", "Education"),
        ("Pencil", "Education"),
        ("School Bag", "Education"),
        
        # Food
        ("Rice", "Food"),
        ("Wheat", "Food"),
        ("Pulses", "Food"),
        ("Flour", "Food"),
        ("Cooking Oil", "Food"),
        ("Sugar", "Food"),
        ("Groceries", "Food"),
        
        # Healthcare
        ("Medicine", "Healthcare"),
        ("First Aid Kit", "Healthcare"),
        ("Toothbrush", "Healthcare"),
        ("Medical Kit", "Healthcare"),
        
        # Footwear
        ("Shoes", "Footwear"),
        ("Slippers", "Footwear"),
        ("Sandals", "Footwear"),
        
        # Accessories
        ("Backpack", "Accessories"),
        ("Handbag", "Accessories"),
        ("Wallet", "Accessories"),
    ]
    
    for name, category in catalog_items:
        Item.objects.get_or_create(name=name, category=category)

class Migration(migrations.Migration):

    dependencies = [
        ('donation', '0003_item_donation_quantity_donation_quantity_remaining_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_items),
    ]
