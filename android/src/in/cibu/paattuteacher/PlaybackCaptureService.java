package in.cibu.paattuteacher;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Process;
import android.util.Base64;
import android.util.Log;

/**
 * Foreground service implementing Android 10+ (API 29+) internal App Audio capture
 * via AudioPlaybackCapture + MediaProjection, compliant with Android 14/15 foreground
 * service type ordering (startForeground BEFORE getMediaProjection).
 *
 * Streams 16 kHz stereo 16-bit PCM blocks (100 ms / 1600 frames) to MainActivity,
 * matching the detector front-end's native 16 kHz stereo operating rate (1:1 decimation).
 */
public class PlaybackCaptureService extends Service {
    private static final String TAG = "PaattuCaptureSvc";

    public static final String ACTION_START = "in.cibu.paattuteacher.action.START_CAPTURE";
    public static final String ACTION_STOP = "in.cibu.paattuteacher.action.STOP_CAPTURE";
    public static final String EXTRA_RESULT_CODE = "result_code";
    public static final String EXTRA_RESULT_DATA = "result_data";

    private static final String CHANNEL_ID = "paattu_app_audio_capture";
    private static final int NOTIF_ID = 4101;
    private static final int SAMPLE_RATE = 16000;
    private static final int FRAMES_PER_BLOCK = 1600; // 100 ms stereo chunks

    public interface Listener {
        void onCaptureStarted(int sampleRate, boolean stereo);
        void onPcmBlock(String base64Pcm, long totalFrames);
        void onCaptureStopped(String errorCode);
    }

    private static volatile Listener activeListener;
    private static volatile boolean capturing = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private MediaProjection mediaProjection;
    private MediaProjection.Callback projectionCallback;
    private AudioRecord audioRecord;
    private Thread captureThread;
    private volatile boolean running = false;

    public static void setListener(Listener listener) {
        activeListener = listener;
    }

    public static boolean isCapturing() {
        return capturing;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopCaptureInternal(null);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (ACTION_START.equals(intent.getAction())) {
            if (Build.VERSION.SDK_INT < 29) {
                notifyStopped("min_sdk");
                stopSelf();
                return START_NOT_STICKY;
            }
            int resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, 0);
            Intent resultData = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(EXTRA_RESULT_DATA, Intent.class)
                    : getLegacyParcelableExtra(intent);
            if (resultData == null) {
                notifyStopped("denied");
                stopSelf();
                return START_NOT_STICKY;
            }

            // Release any prior session resources BEFORE promoting to foreground so we
            // never call stopForeground() between startForeground() and getMediaProjection().
            releaseCaptureResourcesOnly();

            // Android 14/15 requirement: startForeground(MEDIA_PROJECTION) MUST precede getMediaProjection()
            ensureNotificationChannel();
            Notification notif = buildNotification();
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(NOTIF_ID, notif);
            }

            startCaptureApi29(resultCode, resultData);
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopCaptureInternal(null);
        super.onDestroy();
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    getString(R.string.notif_channel_name),
                    NotificationManager.IMPORTANCE_LOW);
            ch.setDescription(getString(R.string.notif_channel_desc));
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Intent stopIntent = new Intent(this, PlaybackCaptureService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(
                this, 1, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        return b.setSmallIcon(R.drawable.ic_notif_music)
                .setContentTitle(getString(R.string.notif_capture_title))
                .setContentText(getString(R.string.notif_capture_text))
                .setContentIntent(openPi)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(
                        null, getString(R.string.notif_action_stop), stopPi).build())
                .build();
    }

    @SuppressWarnings("deprecation")
    private static Intent getLegacyParcelableExtra(Intent intent) {
        return intent.getParcelableExtra(EXTRA_RESULT_DATA);
    }

    private void startCaptureApi29(int resultCode, Intent resultData) {
        if (Build.VERSION.SDK_INT < 29) {
            stopCaptureInternal("min_sdk");
            stopSelf();
            return;
        }

        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        if (mpm == null) {
            stopCaptureInternal("no_projection_mgr");
            stopSelf();
            return;
        }

        try {
            mediaProjection = mpm.getMediaProjection(resultCode, resultData);
        } catch (Exception e) {
            Log.e(TAG, "getMediaProjection failed", e);
            stopCaptureInternal("denied");
            stopSelf();
            return;
        }
        if (mediaProjection == null) {
            stopCaptureInternal("denied");
            stopSelf();
            return;
        }

        // Android 14+ requires registering a MediaProjection.Callback before starting capture
        projectionCallback = new MediaProjection.Callback() {
            @Override
            public void onStop() {
                stopCaptureInternal(null);
                stopSelf();
            }
        };
        mediaProjection.registerCallback(projectionCallback, mainHandler);

        AudioPlaybackCaptureConfiguration config = new AudioPlaybackCaptureConfiguration.Builder(mediaProjection)
                .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
                .addMatchingUsage(AudioAttributes.USAGE_GAME)
                .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
                .build();

        AudioFormat format = new AudioFormat.Builder()
                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                .setSampleRate(SAMPLE_RATE)
                .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
                .build();

        int minBuf = AudioRecord.getMinBufferSize(
                SAMPLE_RATE, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT);
        int blockBytes = FRAMES_PER_BLOCK * 4; // 2 channels * 2 bytes/sample
        int recordBufBytes = Math.max(minBuf * 2, blockBytes * 4);

        try {
            audioRecord = new AudioRecord.Builder()
                    .setAudioFormat(format)
                    .setBufferSizeInBytes(recordBufBytes)
                    .setAudioPlaybackCaptureConfig(config)
                    .build();
        } catch (Exception e) {
            Log.e(TAG, "AudioRecord creation failed", e);
            stopCaptureInternal("audio_init_failed");
            stopSelf();
            return;
        }

        if (audioRecord.getState() != AudioRecord.STATE_INITIALIZED) {
            Log.e(TAG, "AudioRecord not initialized");
            stopCaptureInternal("audio_init_failed");
            stopSelf();
            return;
        }

        running = true;
        capturing = true;
        try {
            audioRecord.startRecording();
        } catch (Exception e) {
            Log.e(TAG, "startRecording failed", e);
            stopCaptureInternal("audio_start_failed");
            stopSelf();
            return;
        }

        Listener l = activeListener;
        if (l != null) l.onCaptureStarted(SAMPLE_RATE, true);

        final AudioRecord rec = audioRecord;
        captureThread = new Thread(() -> runCaptureLoop(rec, blockBytes), "PaattuPlaybackCapture");
        captureThread.start();
    }

    private void runCaptureLoop(AudioRecord rec, int blockBytes) {
        Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO);
        byte[] buf = new byte[blockBytes];
        long totalFrames = 0;

        while (running) {
            int offset = 0;
            while (running && offset < blockBytes) {
                int read = rec.read(buf, offset, blockBytes - offset);
                if (read < 0) {
                    Log.w(TAG, "AudioRecord read error: " + read);
                    running = false;
                    break;
                }
                if (read == 0) continue;
                offset += read;
            }
            if (!running || offset < 4) break;

            int validBytes = offset - (offset % 4);
            totalFrames += (validBytes / 4);
            String b64 = Base64.encodeToString(buf, 0, validBytes, Base64.NO_WRAP);
            Listener l = activeListener;
            if (l != null) {
                l.onPcmBlock(b64, totalFrames);
            }
        }
    }

    private boolean releaseCaptureResourcesOnly() {
        boolean wasActive = running || capturing || audioRecord != null || mediaProjection != null;
        running = false;
        capturing = false;

        AudioRecord rec = audioRecord;
        audioRecord = null;
        if (rec != null) {
            try { rec.stop(); } catch (Exception ignored) {}
            try { rec.release(); } catch (Exception ignored) {}
        }

        Thread t = captureThread;
        captureThread = null;
        if (t != null && t != Thread.currentThread()) {
            try { t.join(350); } catch (InterruptedException ignored) {}
        }

        MediaProjection proj = mediaProjection;
        mediaProjection = null;
        MediaProjection.Callback cb = projectionCallback;
        projectionCallback = null;
        if (proj != null) {
            if (cb != null) {
                try { proj.unregisterCallback(cb); } catch (Exception ignored) {}
            }
            try { proj.stop(); } catch (Exception ignored) {}
        }
        return wasActive;
    }

    private void stopCaptureInternal(String errorCode) {
        boolean wasActive = releaseCaptureResourcesOnly();

        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {}

        if (wasActive || errorCode != null) {
            notifyStopped(errorCode);
        }
    }

    private void notifyStopped(String errorCode) {
        Listener l = activeListener;
        if (l != null) {
            l.onCaptureStopped(errorCode);
        }
    }
}
