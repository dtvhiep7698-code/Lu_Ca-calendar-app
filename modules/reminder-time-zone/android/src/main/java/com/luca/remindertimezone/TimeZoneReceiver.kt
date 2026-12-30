package com.luca.remindertimezone

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.triggers.DateTrigger
import expo.modules.notifications.service.delegates.ExpoSchedulingDelegate
import java.text.ParsePosition
import java.text.SimpleDateFormat
import java.util.Locale

private const val LATE_REMINDER_DELAY_MS = 5_000L

class TimeZoneReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_TIMEZONE_CHANGED) return
    val scheduler = ExpoSchedulingDelegate(context)
    val localTimeFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US)
    scheduler.getAllScheduledNotifications().forEach { request ->
      val trigger = request.trigger as? DateTrigger ?: return@forEach
      val localTime = localTimeFormat.parse(request.identifier, ParsePosition(0)) ?: return@forEach
      val timestamp = maxOf(localTime.time, System.currentTimeMillis() + LATE_REMINDER_DELAY_MS)
      scheduler.scheduleNotification(NotificationRequest(request.identifier, request.content, DateTrigger(trigger.channelId, timestamp)))
    }
  }
}
