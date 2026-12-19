package io.github.hubertkubiak.smallerisbetter;

import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/**
 * Receives photos shared to the app ("Share → SmallPick" in the gallery) and
 * passes them to the web app as a "filesShared" event.
 *
 * Only the content:// addresses travel over the bridge, not the photos: the web
 * app reads each one through Capacitor's local server (Capacitor.convertFileSrc).
 * Events are retained until the web app starts listening, so photos shared
 * while the app was closed are not lost.
 */
@CapacitorPlugin(name = "SharedFiles")
public class SharedFilesPlugin extends Plugin {

    @Override
    public void load() {
        handleIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            Uri uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (uri != null) uris.add(uri);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) {
            List<Uri> list = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (list != null) uris.addAll(list);
        } else {
            return;
        }
        // Handled once: a recreated activity (e.g. after rotation) must not add the same photos again.
        intent.setAction(null);

        ContentResolver resolver = getContext().getContentResolver();
        JSArray files = new JSArray();
        for (Uri uri : uris) {
            JSObject file = new JSObject();
            file.put("uri", uri.toString());
            file.put("name", displayName(resolver, uri));
            file.put("type", resolver.getType(uri));
            files.put(file);
        }
        if (files.length() == 0) return;

        JSObject data = new JSObject();
        data.put("files", files);
        notifyListeners("filesShared", data, true);
    }

    /** The file name the sharing app reports, or the last part of the address. */
    private static String displayName(ContentResolver resolver, Uri uri) {
        try (Cursor cursor = resolver.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && !cursor.isNull(0)) {
                return cursor.getString(0);
            }
        } catch (RuntimeException ignored) {
            // Some providers do not support queries; fall back below.
        }
        String last = uri.getLastPathSegment();
        return last != null ? last : "photo";
    }
}
