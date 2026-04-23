from rest_framework import serializers
from .models import Admin, News, User, Magazine, Category, Tag, Purchase

class AdminSerializer(serializers.ModelSerializer):
    _id = serializers.CharField(source='id', read_only=True)

    class Meta:
        model = Admin
        fields = ['_id', 'id', 'username', 'email', 'createdAt', 'updatedAt']

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug']

class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name']

class NewsSerializer(serializers.ModelSerializer):
    _id = serializers.CharField(source='id', read_only=True)
    category = serializers.SlugRelatedField(
        slug_field='name',
        queryset=Category.objects.all(),
        allow_null=True
    )
    tags = serializers.SlugRelatedField(
        many=True,
        slug_field='name',
        queryset=Tag.objects.all()
    )
    
    class Meta:
        model = News
        fields = [
            '_id', 'id', 'title', 'description', 'content', 'author', 'category',
            'imageUrl', 'imagePublicId', 'tags', 'isFeatured', 'views',
            'contentBlocks', 'createdAt', 'updatedAt'
        ]

class NewsListSerializer(serializers.ModelSerializer):
    _id = serializers.CharField(source='id', read_only=True)
    category = serializers.SlugRelatedField(
        slug_field='name',
        read_only=True
    )
    tags = serializers.SlugRelatedField(
        many=True,
        slug_field='name',
        read_only=True
    )
    class Meta:
        model = News
        fields = [
            '_id', 'id', 'title', 'description', 'content', 'author', 'category',
            'imageUrl', 'imagePublicId', 'tags', 'isFeatured', 'views',
            'contentBlocks', 'createdAt', 'updatedAt'
        ]

class UserSerializer(serializers.ModelSerializer):
    _id = serializers.CharField(source='id', read_only=True)
    purchased_magazines = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['_id', 'id', 'name', 'email', 'purchased_magazines', 'createdAt', 'updatedAt']

    def get_purchased_magazines(self, obj):
        # Return list of magazine IDs for backward compatibility
        return list(obj.purchases.values_list('magazine_id', flat=True))

class MagazineSerializer(serializers.ModelSerializer):
    _id = serializers.CharField(source='id', read_only=True)
    class Meta:
        model = Magazine
        fields = ['_id', 'id', 'title', 'description', 'createdAt', 'updatedAt']
