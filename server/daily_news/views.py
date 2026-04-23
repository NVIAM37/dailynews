import json
import math
from datetime import timedelta
from django.utils import timezone
from django.db.models import F, Q
from rest_framework.decorators import api_view, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
import cloudinary.uploader

from .models import Admin, News, Category, Tag
from .serializers import AdminSerializer, NewsSerializer, NewsListSerializer
from .utils import generate_token
from .decorators import protect
from django.views.decorators.csrf import csrf_exempt

# 1. Hardcoded Admin Credentials
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"


# 2. Login Functionality
@csrf_exempt
@api_view(['POST', 'GET'])
def custom_admin_login(request):
    if request.method == 'POST':
        # Check multiple sources: request.data (JSON) or request.POST (Form Data)
        data = request.data if request.data else request.POST
        
        email = (data.get('email') or data.get('username') or "").strip().lower()
        password = (data.get('password') or "").strip()

        print(f"DEBUG LOGIN Attempt: User='{email}', Password='{password}'")
        
        # Hardcoded check (Case-Insensitive for Email)
        target_email = ADMIN_EMAIL.lower()
        target_user = "admin"
        
        is_valid_user = (email == target_email or email == target_user)
        is_valid_pass = (password == ADMIN_PASSWORD)

        if is_valid_user and is_valid_pass:
            print("DEBUG LOGIN: SUCCESS")
            request.session['is_admin'] = True
            request.session['admin_email'] = ADMIN_EMAIL
            request.session.modified = True
            
            # 7. ADDED for React Compatibility:
            token = generate_token(999, role='admin') # Dummy ID for hardcoded admin
            
            return Response({
                'message': 'Login successful',
                'admin': {
                    'username': 'Admin',
                    'email': ADMIN_EMAIL,
                    'role': 'admin'
                },
                'token': token,
                'redirect': '/admin/dashboard/'
            }, status=200)
        else:
            print(f"DEBUG LOGIN: FAILED. Expected: {target_email} / {ADMIN_PASSWORD}")
            return Response({'message': 'Invalid credentials'}, status=401)
    
    # Optional: Serve a simple HTML form for GET requests
    return Response({'message': 'Please use POST to login with email and password'}, status=200)

# 4. Logout Functionality
@api_view(['POST', 'GET'])
def custom_admin_logout(request):
    # Clear session
    request.session.flush()
    return Response({'message': 'Logged out successfully', 'redirect': '/admin/login/'})

# 5. Protected Dashboard View
@api_view(['GET'])
@protect  # This decorator handles the session check
def admin_dashboard(request):
    return Response({
        'message': 'Welcome to the Admin Dashboard',
        'admin_email': request.session.get('admin_email'),
        'stats': {
            'total_news': News.objects.count()
        }
    })

@api_view(['GET'])
@protect
def get_me(request):
    return Response({
        'admin': {
            'username': request.session.get('admin_email', 'Admin'),
            'role': 'admin'
        }
    })


@api_view(['GET'])
def get_all_news(request):
    page = int(request.GET.get('page', 1))
    limit = int(request.GET.get('limit', 12))
    category = request.GET.get('category', '')
    search = request.GET.get('search', '')
    
    queryset = News.objects.all()
    
    if category and category.lower() != 'all':
        queryset = queryset.filter(category=category)
        
    if search:
        queryset = queryset.filter(
            Q(title__icontains=search) | 
            Q(description__icontains=search) | 
            Q(tags__icontains=search)
        )
        
    total = queryset.count()
    start = (page - 1) * limit
    end = start + limit
    
    news = queryset[start:end]
    serializer = NewsListSerializer(news, many=True)
    
    return Response({
        'news': serializer.data,
        'pagination': {
            'total': total,
            'page': page,
            'pages': math.ceil(total / limit) if limit > 0 else 0,
            'limit': limit
        }
    })

@api_view(['GET'])
def get_featured_news(request):
    news = News.objects.filter(isFeatured=True).first()
    if not news:
        news = News.objects.first()
    
    if news:
        serializer = NewsListSerializer(news)
        return Response(serializer.data)
    return Response({'message': 'No news found.'}, status=404)

@api_view(['GET'])
def get_latest_news(request):
    limit = int(request.GET.get('limit', 2))
    last_24h = timezone.now() - timedelta(hours=24)
    news = News.objects.filter(createdAt__gte=last_24h).order_by('-createdAt')[:limit]
    serializer = NewsListSerializer(news, many=True)
    return Response({
        'news': serializer.data,
        'count': len(serializer.data),
        'since': last_24h.isoformat()
    })

@api_view(['GET'])
def get_trending_news(request):
    limit = int(request.GET.get('limit', 5))
    news = News.objects.order_by('-views', '-createdAt')[:limit]
    serializer = NewsListSerializer(news, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@protect
def get_stats(request):
    today = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
    total = News.objects.count()
    featured = News.objects.filter(isFeatured=True).count()
    today_posts = News.objects.filter(createdAt__gte=today).count()
    
    return Response({
        'totalArticles': total,
        'featuredArticles': featured,
        'todayPosts': today_posts
    })

@api_view(['GET'])
def get_news_by_id(request, pk):
    try:
        news = News.objects.get(pk=pk)
        News.objects.filter(pk=pk).update(views=F('views') + 1)
        news.refresh_from_db()
        
        related = News.objects.filter(category=news.category).exclude(pk=pk)[:3]
        
        return Response({
            'news': NewsSerializer(news).data,
            'related': NewsListSerializer(related, many=True).data
        })
    except (News.DoesNotExist, ValueError):
        return Response({'message': 'News not found'}, status=404)

@api_view(['POST'])
@protect
@parser_classes([MultiPartParser, FormParser])
def create_news(request):
    data = request.data
    
    tags_data = data.get('tags', [])
    if isinstance(tags_data, str):
        try:
            tags = json.loads(tags_data)
        except:
            tags = [t.strip() for t in tags_data.split(',') if t.strip()]
    else:
        tags = tags_data
        
    is_featured = str(data.get('isFeatured', 'false')).lower() == 'true'
    
    image_file = request.FILES.get('image')
    if not image_file:
        return Response({'message': 'Image is required'}, status=400)
    
    upload_res = cloudinary.uploader.upload(
        image_file, 
        folder='dailynews',
        transformation=[{'width': 1200, 'height': 800, 'crop': 'limit', 'quality': 'auto'}],
        allowed_formats=['jpg', 'jpeg', 'png', 'webp']
    )
    
    if is_featured:
        News.objects.filter(isFeatured=True).update(isFeatured=False)
        
    category_name = data.get('category')
    category_obj = None
    if category_name:
        category_obj, _ = Category.objects.get_or_create(
            name=category_name, 
            defaults={'slug': category_name.lower().replace(' ', '-')}
        )

    # Process content blocks and upload block images
    content_blocks = json.loads(data.get('contentBlocks', '[]')) if isinstance(data.get('contentBlocks'), str) else data.get('contentBlocks', [])
    block_images = request.FILES.getlist('blockImages')
    
    img_idx = 0
    processed_blocks = []
    for block in content_blocks:
        if block.get('type') == 'image' and block.get('imageUrl') == '__new__':
            if img_idx < len(block_images):
                try:
                    block_upload_res = cloudinary.uploader.upload(
                        block_images[img_idx],
                        folder='dailynews/blocks',
                        transformation=[{'width': 1000, 'quality': 'auto'}],
                        allowed_formats=['jpg', 'jpeg', 'png', 'webp']
                    )
                    block['imageUrl'] = block_upload_res.get('secure_url')
                    block['imagePublicId'] = block_upload_res.get('public_id')
                except Exception as e:
                    print(f"Error uploading block image: {e}")
                img_idx += 1
        processed_blocks.append(block)

    news = News.objects.create(
        title=data.get('title'),
        description=data.get('description'),
        content=data.get('content'),
        author=data.get('author', 'DailyNews Staff'),
        category=category_obj,
        imageUrl=upload_res.get('secure_url'),
        imagePublicId=upload_res.get('public_id'),
        contentBlocks=processed_blocks,
        isFeatured=is_featured
    )
    
    if tags:
        tag_objs = []
        for tag_name in tags:
            tag, _ = Tag.objects.get_or_create(name=tag_name.strip())
            tag_objs.append(tag)
        news.tags.set(tag_objs)
    
    return Response({
        'message': 'News created successfully',
        'news': NewsSerializer(news).data
    }, status=201)

@api_view(['PUT'])
@protect
@parser_classes([MultiPartParser, FormParser])
def update_news(request, pk):
    try:
        news = News.objects.get(pk=pk)
    except (News.DoesNotExist, ValueError):
        return Response({'message': 'News not found'}, status=404)
        
    data = request.data
    
    if 'tags' in dict(request.data):
        tags_data = data.get('tags', [])
        if isinstance(tags_data, str):
            try:
                tags = json.loads(tags_data)
            except:
                tags = [t.strip() for t in tags_data.split(',') if t.strip()]
        else:
            tags = tags_data
        
        tag_objs = []
        for tag_name in tags:
            tag, _ = Tag.objects.get_or_create(name=tag_name.strip())
            tag_objs.append(tag)
        news.tags.set(tag_objs)

    if 'isFeatured' in data:
        is_featured = str(data.get('isFeatured', news.isFeatured)).lower() == 'true'
        if is_featured and not news.isFeatured:
            News.objects.filter(isFeatured=True).update(isFeatured=False)
        news.isFeatured = is_featured

    news.title = data.get('title', news.title)
    news.description = data.get('description', news.description)
    news.content = data.get('content', news.content)
    
    if 'contentBlocks' in data:
        content_blocks = json.loads(data.get('contentBlocks', '[]')) if isinstance(data.get('contentBlocks'), str) else data.get('contentBlocks', [])
        block_images = request.FILES.getlist('blockImages')
        
        img_idx = 0
        processed_blocks = []
        for block in content_blocks:
            if block.get('type') == 'image' and block.get('imageUrl') == '__new__':
                if img_idx < len(block_images):
                    try:
                        block_upload_res = cloudinary.uploader.upload(
                            block_images[img_idx],
                            folder='dailynews/blocks',
                            transformation=[{'width': 1000, 'quality': 'auto'}],
                            allowed_formats=['jpg', 'jpeg', 'png', 'webp']
                        )
                        block['imageUrl'] = block_upload_res.get('secure_url')
                        block['imagePublicId'] = block_upload_res.get('public_id')
                    except Exception as e:
                        print(f"Error uploading block image: {e}")
                    img_idx += 1
            processed_blocks.append(block)
        news.contentBlocks = processed_blocks

    news.author = data.get('author', news.author)
    
    category_name = data.get('category')
    if category_name:
        category_obj, _ = Category.objects.get_or_create(
            name=category_name, 
            defaults={'slug': category_name.lower().replace(' ', '-')}
        )
        news.category = category_obj
    
    image_file = request.FILES.get('image')
    if image_file:
        if news.imagePublicId:
            try:
                cloudinary.uploader.destroy(news.imagePublicId)
            except:
                pass
        
        upload_res = cloudinary.uploader.upload(
            image_file, 
            folder='dailynews',
            transformation=[{'width': 1200, 'height': 800, 'crop': 'limit', 'quality': 'auto'}],
            allowed_formats=['jpg', 'jpeg', 'png', 'webp']
        )
        news.imageUrl = upload_res.get('secure_url')
        news.imagePublicId = upload_res.get('public_id')
        
    news.save()
    return Response({
        'message': 'News updated successfully',
        'news': NewsSerializer(news).data
    })

@api_view(['DELETE'])
@protect
def delete_news(request, pk):
    try:
        news = News.objects.get(pk=pk)
        if news.imagePublicId:
            try:
                cloudinary.uploader.destroy(news.imagePublicId)
            except:
                pass
        news.delete()
        return Response({'message': 'News removed'})
    except (News.DoesNotExist, ValueError):
        return Response({'message': 'News not found'}, status=404)

@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser])
def news_list_create(request):
    if request.method == 'GET':
        return get_all_news(request._request)
    elif request.method == 'POST':
        return create_news(request._request)

@api_view(['GET', 'PUT', 'DELETE'])
@parser_classes([MultiPartParser, FormParser])
def news_detail(request, pk):
    if request.method == 'GET':
        return get_news_by_id(request._request, pk=pk)
    elif request.method == 'PUT':
        return update_news(request._request, pk=pk)
    elif request.method == 'DELETE':
        return delete_news(request._request, pk=pk)

