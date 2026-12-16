from django.contrib import admin

from .models import Activity, GlucoseReading, InsulinDose, Meal, SleepEntry, StressEntry

admin.site.register(GlucoseReading)
admin.site.register(Meal)
admin.site.register(InsulinDose)
admin.site.register(Activity)
admin.site.register(SleepEntry)
admin.site.register(StressEntry)
