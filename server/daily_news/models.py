from django.db import models
from django.contrib.auth.hashers import make_password, check_password

class Admin(models.Model):
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=255)
    createdAt = models.DateTimeField(auto_now_add=True)
    updatedAt = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if self.password and not self.password.startswith('pbkdf2_'):
            self.password = make_password(self.password)
        super().save(*args, **kwargs)

    def compare_password(self, raw_password):
        return check_password(raw_password, self.password)

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name_plural = "Categories"

class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name

class News(models.Model):
    title = models.CharField(max_length=200, db_index=True)
    description = models.CharField(max_length=500)
    content = models.TextField()
    author = models.CharField(max_length=100, default='DailyNews Staff')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='news')
    imageUrl = models.URLField(max_length=500)
    imagePublicId = models.CharField(max_length=200, blank=True, null=True)
    tags = models.ManyToManyField(Tag, related_name='news', blank=True)
    contentBlocks = models.JSONField(default=list, blank=True)
    isFeatured = models.BooleanField(default=False)
    views = models.IntegerField(default=0)
    createdAt = models.DateTimeField(auto_now_add=True, db_index=True)
    updatedAt = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-createdAt']

    def __str__(self):
        return self.title

class User(models.Model):
    name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=255)
    isPaid = models.BooleanField(default=False)
    createdAt = models.DateTimeField(auto_now_add=True)
    updatedAt = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if self.password and not self.password.startswith('pbkdf2_'):
            self.password = make_password(self.password)
        super().save(*args, **kwargs)

    def compare_password(self, raw_password):
        return check_password(raw_password, self.password)

    def __str__(self):
        return self.email

class Magazine(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    filePath = models.TextField()  # Relative path
    createdAt = models.DateTimeField(auto_now_add=True)
    updatedAt = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-createdAt']

    def __str__(self):
        return self.title

class Purchase(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='purchases')
    magazine = models.ForeignKey(Magazine, on_delete=models.CASCADE, related_name='buyers')
    purchasedAt = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'magazine')
