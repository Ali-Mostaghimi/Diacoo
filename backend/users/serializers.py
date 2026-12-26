from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from tracking.meal_times import usual_meal_times

from .models import UserProfile


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'first_name', 'last_name', 'email')


class UserProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    usual_meal_times = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = (
            'id',
            'user',
            'wake_time',
            'sleep_time',
            'breakfast_time',
            'lunch_time',
            'dinner_time',
            'usual_meal_times',
            'lantus_time',
            'morning_stress_time',
            'evening_stress_time',
            'lantus_dose',
            'novorapid_breakfast_dose',
            'novorapid_lunch_dose',
            'novorapid_dinner_dose',
            'timezone',
            'language',
            'onboarding_completed',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')

    def get_usual_meal_times(self, profile):
        return usual_meal_times(profile.user)


class UserWithProfileSerializer(UserSerializer):
    profile = UserProfileSerializer(read_only=True)

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ('profile',)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'password')
        read_only_fields = ('id',)

    def validate(self, attrs):
        candidate = User(**{key: value for key, value in attrs.items() if key != 'password'})
        try:
            validate_password(attrs['password'], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': list(error.messages)})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)
