import os
from django.conf import settings
from rest_framework.decorators import api_view, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.http import FileResponse
from .models import Magazine, Purchase
from .serializers import MagazineSerializer
from .decorators import protect, protect_access
import time
from pypdf import PdfReader, PdfWriter

def get_abs_path(relative_path):
    return os.path.join(settings.BASE_DIR, relative_path)

@api_view(['POST'])
@protect
@parser_classes([MultiPartParser, FormParser])
def upload_magazine(request):
    pdf = request.FILES.get('pdf')
    title = request.data.get('title')
    description = request.data.get('description', '')
    
    if not pdf:
        return Response({'message': 'Please upload a PDF file'}, status=400)
    
    if not title or len(title.strip()) < 3:
        return Response({'message': 'Title must be at least 3 characters long'}, status=400)
        
    media_magazines_dir = os.path.join(settings.MEDIA_ROOT, 'magazines')
    os.makedirs(media_magazines_dir, exist_ok=True)
    
    # Save the file
    ext = os.path.splitext(pdf.name)[1].lower()
    if ext != '.pdf':
        return Response({'message': 'Only PDF files are allowed!'}, status=400)
    
    filename = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}{ext}"
    filepath_abs = os.path.join(media_magazines_dir, filename)
    
    with open(filepath_abs, 'wb+') as dest:
        for chunk in pdf.chunks():
            dest.write(chunk)
            
    # Relpath calculation to match the node logic exactly
    # Node logic: relPath = path.relative(path.join(__dirname, '..'), req.file.path).replace(/\\/g, '/')
    # This was "media/magazines/123.pdf"
    rel_path = f"media/magazines/{filename}"
    
    magazine = Magazine.objects.create(
        title=title.strip(),
        description=description.strip(),
        filePath=rel_path
    )
    
    return Response({
        'message': 'Magazine uploaded successfully',
        'data': MagazineSerializer(magazine).data
    }, status=201)

@api_view(['GET'])
def get_magazines(request):
    mags = Magazine.objects.all()
    return Response(MagazineSerializer(mags, many=True).data)

@api_view(['GET', 'PUT', 'DELETE'])
@parser_classes([MultiPartParser, FormParser])
def magazine_detail(request, pk):
    if request.method == 'GET':
        try:
            mag = Magazine.objects.get(pk=pk)
            return Response(MagazineSerializer(mag).data)
        except (Magazine.DoesNotExist, ValueError):
            return Response({'message': 'Magazine not found'}, status=404)
    elif request.method == 'PUT':
        return update_magazine(request._request, pk=pk)
    elif request.method == 'DELETE':
        return delete_magazine(request._request, pk=pk)

@api_view(['PUT'])
@protect
@parser_classes([MultiPartParser, FormParser])
def update_magazine(request, pk):
    try:
        mag = Magazine.objects.get(pk=pk)
        mag.title = request.data.get('title', mag.title)
        mag.description = request.data.get('description', mag.description)
        mag.save()
        return Response({
            'message': 'Magazine updated successfully',
            'data': MagazineSerializer(mag).data
        })
    except (Magazine.DoesNotExist, ValueError):
        return Response({'message': 'Magazine not found'}, status=404)

@api_view(['DELETE'])
@protect
def delete_magazine(request, pk):
    try:
        mag = Magazine.objects.get(pk=pk)
        abs_path = get_abs_path(mag.filePath)
        if os.path.exists(abs_path):
            os.remove(abs_path)
        mag.delete()
        return Response({'message': 'Magazine deleted successfully'})
    except (Magazine.DoesNotExist, ValueError):
        return Response({'message': 'Magazine not found'}, status=404)

@api_view(['GET'])
def get_magazine_cover(request, pk):
    try:
        mag = Magazine.objects.get(pk=pk)
        abs_path = get_abs_path(mag.filePath)
        if not os.path.exists(abs_path):
            return Response({'message': 'File not found'}, status=404)
            
        cover_path = f"{abs_path}_cover.pdf"
        if os.path.exists(cover_path):
            return FileResponse(open(cover_path, 'rb'), content_type='application/pdf')
            
        reader = PdfReader(abs_path)
        writer = PdfWriter()
        if len(reader.pages) > 0:
            writer.add_page(reader.pages[0])
            
        with open(cover_path, 'wb') as f:
            writer.write(f)
            
        return FileResponse(open(cover_path, 'rb'), content_type='application/pdf')
    except (Magazine.DoesNotExist, ValueError):
        return Response({'message': 'Magazine not found'}, status=404)
    except Exception as e:
        return Response({'message': 'Error generating cover'}, status=500)

@api_view(['GET'])
@protect_access
def get_magazine_access(request, pk):
    try:
        mag = Magazine.objects.get(pk=pk)
        
        is_admin = getattr(request, 'admin', None) is not None
        has_purchased = False
        
        if getattr(request, 'user', None):
            has_purchased = Purchase.objects.filter(user=request.user, magazine=mag).exists()
            
        if is_admin or has_purchased:
            return Response({'url': f"/api/magazines/{mag.id}/download"})
            
        return Response({'message': 'Payment required'}, status=403)
    except (Magazine.DoesNotExist, ValueError):
        return Response({'message': 'Magazine not found'}, status=404)

@api_view(['GET'])
@protect_access
def get_magazine_download(request, pk):
    try:
        mag = Magazine.objects.get(pk=pk)
        
        is_admin = getattr(request, 'admin', None) is not None
        has_purchased = False
        
        if getattr(request, 'user', None):
            has_purchased = Purchase.objects.filter(user=request.user, magazine=mag).exists()
            
        if not (is_admin or has_purchased):
            return Response({'message': 'Payment required to download this magazine'}, status=403)
            
        abs_path = get_abs_path(mag.filePath)
        if not os.path.exists(abs_path):
            return Response({'message': 'File not found on server'}, status=404)
            
        return FileResponse(open(abs_path, 'rb'), content_type='application/pdf')
    except (Magazine.DoesNotExist, ValueError):
        return Response({'message': 'Magazine not found'}, status=404)

@api_view(['PUT', 'DELETE'])
@parser_classes([MultiPartParser, FormParser])
def composite_magazine_mutations(request, pk):
    if request.method == 'PUT':
        return update_magazine(request._request, pk=pk)
    else:
        return delete_magazine(request._request, pk=pk)
