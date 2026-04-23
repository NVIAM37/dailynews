from django.urls import path
from . import views, magazine_views, user_views

urlpatterns = [
    # Admin Custom Session Authentication
    path('auth/login', views.custom_admin_login),
    path('auth/logout', views.custom_admin_logout),
    path('auth/me', views.get_me),
    
    # Requirement: Standard Admin Routes
    path('admin/login/', views.custom_admin_login),
    path('admin/dashboard/', views.admin_dashboard),
    path('admin/logout/', views.custom_admin_logout),

    
    # User
    path('user/register', user_views.register_user),
    path('user/login', user_views.login_user),
    path('user/me', user_views.get_me),
    path('user/buy-magazine/<str:pk>', user_views.buy_magazine),
    
    # News custom routes
    path('news/featured', views.get_featured_news),
    path('news/featured/', views.get_featured_news),
    path('news/latest', views.get_latest_news),
    path('news/latest/', views.get_latest_news),
    path('news/trending', views.get_trending_news),
    path('news/trending/', views.get_trending_news),
    path('news/admin/stats', views.get_stats),
    
    # News base paths
    path('news', views.news_list_create),
    path('news/', views.news_list_create),
    path('news/<str:pk>', views.news_detail),
    path('news/<str:pk>/', views.news_detail),
    
    # Admin only magazine paths
    path('magazines/upload', magazine_views.upload_magazine),

    # Magazines
    path('magazines', magazine_views.get_magazines),
    path('magazines/', magazine_views.get_magazines),
    path('magazines/<str:pk>', magazine_views.magazine_detail),
    path('magazines/<str:pk>/', magazine_views.magazine_detail),
    path('magazines/<str:pk>/access', magazine_views.get_magazine_access),
    path('magazines/<str:pk>/cover', magazine_views.get_magazine_cover),
    path('magazines/<str:pk>/download', magazine_views.get_magazine_download),
]

