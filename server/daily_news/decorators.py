from functools import wraps
from rest_framework.response import Response
from .utils import verify_token
from .models import Admin, User

from django.shortcuts import redirect

def protect(view_func):
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        # 6. Admin Dashboard Protection
        if not request.session.get('is_admin'):
            # Return 401 for API requests, redirect for browser requests
            if request.path.startswith('/api/') or request.headers.get('Accept') == 'application/json':
                return Response({'message': 'Not authorized, please login'}, status=401)
            return redirect('/admin/login/')
        
        return view_func(request, *args, **kwargs)
    return _wrapped_view


def protect_access(view_func):
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return Response({'message': 'Not authorized, no token'}, status=401)
            
        token = auth_header.split(' ')[1]
        payload = verify_token(token)
        
        if not payload:
            return Response({'message': 'Not authorized, token invalid'}, status=401)
            
        role = payload.get('role')
        request.admin = None
        request.user = None
        
        if role == 'admin' or role is None:
            try:
                request.admin = Admin.objects.get(id=payload['id'])
                return view_func(request, *args, **kwargs)
            except Admin.DoesNotExist:
                pass
                
        if role == 'user':
            try:
                request.user = User.objects.get(id=payload['id'])
                return view_func(request, *args, **kwargs)
            except User.DoesNotExist:
                pass
                
        return Response({'message': 'Not authorized, user/admin not found'}, status=401)
    return _wrapped_view
