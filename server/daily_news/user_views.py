from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import User, Purchase, Magazine
from .serializers import UserSerializer
from .utils import generate_token
from .decorators import protect_access

@api_view(['POST'])
def register_user(request):
    data = request.data
    required = ['name', 'email', 'password']
    if not all(k in data for k in required):
        return Response({'message': 'Please provide all fields'}, status=400)
    
    if User.objects.filter(email=data['email']).exists():
        return Response({'message': 'User already exists'}, status=400)
        
    user = User.objects.create(
        name=data['name'],
        email=data['email'],
        password=data['password']
    )
    
    token = generate_token(user.id, role='user')
    return Response({
        'message': 'User registered successfully',
        'user': UserSerializer(user).data,
        'token': token
    }, status=201)

@api_view(['POST'])
def login_user(request):
    data = request.data
    if 'email' not in data or 'password' not in data:
        return Response({'message': 'Please provide email and password'}, status=400)
        
    try:
        user = User.objects.get(email=data['email'])
        if user.compare_password(data['password']):
            token = generate_token(user.id, role='user')
            return Response({
                'user': UserSerializer(user).data,
                'token': token
            })
        else:
            return Response({'message': 'Invalid credentials'}, status=401)
    except User.DoesNotExist:
        return Response({'message': 'Invalid credentials'}, status=401)

@api_view(['GET'])
@protect_access
def get_me(request):
    if hasattr(request, 'user') and request.user:
        return Response({'user': UserSerializer(request.user).data})
    return Response({'message': 'User not found'}, status=404)

@api_view(['POST'])
@protect_access
def buy_magazine(request, pk):
    # This is a mocked/demo endpoint to simulate successfully paying via Cashfree
    # In production, this logic goes inside the Cashfree webhook callback!
    if not hasattr(request, 'user') or not request.user:
        return Response({'message': 'Must be logged in as user to buy.'}, status=401)
        
    user = request.user
    mag_id = pk
    
    try:
        magazine = Magazine.objects.get(pk=mag_id)
        Purchase.objects.get_or_create(user=user, magazine=magazine)
        
        # Get list of purchased magazine IDs for response compatibility
        purchased_ids = list(user.purchases.values_list('magazine_id', flat=True))
        
        return Response({
            'message': 'Magazine purchased successfully!', 
            'purchased_magazines': purchased_ids
        })
    except Magazine.DoesNotExist:
        return Response({'message': 'Magazine not found'}, status=404)
