import re
from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import UserProfile


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        identifier = attrs.get(self.username_field, '')
        if '@' in identifier:
            user = User.objects.filter(email=identifier).first()
            if user:
                attrs[self.username_field] = user.username
        return super().validate(attrs)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    matricula = serializers.CharField(required=False, allow_blank=True, allow_null=True, write_only=True)

    class Meta:
        model = User
        fields = ('username', 'email', 'first_name', 'last_name', 'password', 'matricula')

    def validate_email(self, value):
        if value and User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Já existe um usuário cadastrado com este e-mail.")
        return value

    def validate_matricula(self, value):
        if value:
            if UserProfile.objects.filter(matricula=value).exists():
                raise serializers.ValidationError("Já existe um usuário cadastrado com esta matrícula.")
            return value
        return None

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("A senha deve ter no mínimo 8 caracteres.")
        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError("A senha deve conter pelo menos uma letra maiúscula.")
        if not re.search(r'[a-z]', value):
            raise serializers.ValidationError("A senha deve conter pelo menos uma letra minúscula.")
        if not re.search(r'\d', value):
            raise serializers.ValidationError("A senha deve conter pelo menos um número.")
        if not re.search(r'[^A-Za-z0-9]', value):
            raise serializers.ValidationError("A senha deve conter pelo menos um caractere especial.")
        return value

    def create(self, validated_data):
        matricula = validated_data.pop('matricula', None) or None
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            password=validated_data['password']
        )
        if matricula:
            user.profile.matricula = matricula
            user.profile.save()
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    role = serializers.CharField(source='profile.role', read_only=True)
    matricula = serializers.CharField(source='profile.matricula', required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'role', 'matricula', 'is_active')
        read_only_fields = ('id', 'username', 'role', 'is_active')

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', None)
        instance = super().update(instance, validated_data)
        if profile_data and 'matricula' in profile_data:
            matricula = profile_data['matricula'] or None
            if matricula and UserProfile.objects.filter(matricula=matricula).exclude(user=instance).exists():
                raise serializers.ValidationError({"matricula": "Já existe um usuário com esta matrícula."})
            instance.profile.matricula = matricula
            instance.profile.save()
        return instance
