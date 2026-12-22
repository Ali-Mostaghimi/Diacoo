from django.conf import settings
from django.utils.translation import gettext as _
from rest_framework import serializers

from .media import signed_media_url
from .models import Activity, GlucoseReading, InsulinDose, Meal, SleepEntry, StressEntry


class UserOwnedSerializer(serializers.ModelSerializer):
    class Meta:
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')


class TimedEntrySerializer(UserOwnedSerializer):
    # The view looks for an earlier copy, so a repeated id is not an error here.
    client_id = serializers.UUIDField(required=False, write_only=True)

    class Meta(UserOwnedSerializer.Meta):
        validators = []

    def update(self, instance, validated_data):
        validated_data.pop('client_id', None)
        return super().update(instance, validated_data)


class GlucoseReadingSerializer(TimedEntrySerializer):
    class Meta(TimedEntrySerializer.Meta):
        model = GlucoseReading
        fields = (
            'id',
            'client_id',
            'user',
            'date',
            'time',
            'timestamp',
            'value',
            'tag',
            'sleep_quality',
            'created_at',
            'updated_at',
        )

    def validate(self, attrs):
        tag = attrs.get('tag', getattr(self.instance, 'tag', None))
        sleep_quality = attrs.get('sleep_quality', getattr(self.instance, 'sleep_quality', None))

        if tag == GlucoseReading.Tag.FASTING and sleep_quality is None:
            raise serializers.ValidationError(
                {'sleep_quality': 'Sleep quality is required for fasting glucose entries.'}
            )
        return attrs

    def create(self, validated_data):
        reading = super().create(validated_data)
        self._sync_sleep_entry(reading)
        return reading

    def update(self, instance, validated_data):
        reading = super().update(instance, validated_data)
        self._sync_sleep_entry(reading)
        return reading

    def _sync_sleep_entry(self, reading):
        if reading.tag == GlucoseReading.Tag.FASTING:
            SleepEntry.objects.update_or_create(
                user=reading.user,
                date=reading.date,
                defaults={
                    'wake_time': reading.time,
                    'quality': reading.sleep_quality,
                },
            )

        if reading.tag == GlucoseReading.Tag.BEDTIME:
            SleepEntry.objects.update_or_create(
                user=reading.user,
                date=reading.date,
                defaults={'sleep_time': reading.time},
            )


class MealSerializer(TimedEntrySerializer):
    class Meta(TimedEntrySerializer.Meta):
        model = Meal
        fields = (
            'id',
            'client_id',
            'user',
            'date',
            'time',
            'timestamp',
            'meal',
            'carbs',
            'image',
            'created_at',
            'updated_at',
        )

    def validate_image(self, image):
        limit = settings.MAX_UPLOAD_MB * 1024 * 1024
        if image and image.size > limit:
            raise serializers.ValidationError(
                _('The photo must be smaller than %(size)s MB.') % {'size': settings.MAX_UPLOAD_MB}
            )
        return image

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['image'] = signed_media_url(instance.image.name if instance.image else None)
        return data


class InsulinDoseSerializer(TimedEntrySerializer):
    class Meta(TimedEntrySerializer.Meta):
        model = InsulinDose
        fields = (
            'id',
            'client_id',
            'user',
            'date',
            'time',
            'timestamp',
            'type',
            'amount',
            'created_at',
            'updated_at',
        )


class ActivitySerializer(TimedEntrySerializer):
    class Meta(TimedEntrySerializer.Meta):
        model = Activity
        fields = (
            'id',
            'client_id',
            'user',
            'date',
            'time',
            'timestamp',
            'duration_minutes',
            'intensity',
            'created_at',
            'updated_at',
        )


class SleepEntrySerializer(UserOwnedSerializer):
    class Meta(UserOwnedSerializer.Meta):
        model = SleepEntry
        fields = (
            'id',
            'user',
            'date',
            'sleep_time',
            'wake_time',
            'quality',
            'created_at',
            'updated_at',
        )


class StressEntrySerializer(TimedEntrySerializer):
    class Meta(TimedEntrySerializer.Meta):
        model = StressEntry
        fields = (
            'id',
            'client_id',
            'user',
            'date',
            'time',
            'timestamp',
            'period',
            'mood',
            'created_at',
            'updated_at',
        )
