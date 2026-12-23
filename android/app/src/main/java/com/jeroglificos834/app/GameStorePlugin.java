package com.jeroglificos834.app;

import android.content.Intent;
import android.net.Uri;
import android.util.AtomicFile;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Keeps the saved games in the app's own files, which Android's backup includes and
 * clearing the browser data does not touch. It also passes today's result to the widget.
 */
@CapacitorPlugin(name = "GameStore")
public class GameStorePlugin extends Plugin {

    private static final String SUFFIX = ".json";
    private final ExecutorService queue = Executors.newSingleThreadExecutor();
    private File folder;

    @Override
    public void load() {
        // res/xml/backup_rules.xml and extraction_rules.xml name this folder too.
        folder = new File(getContext().getFilesDir(), "Partidas");
        opened(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        opened(intent);
    }

    @Override
    protected void handleOnDestroy() {
        queue.shutdown();
    }

    /** The widget opens jeroglificos://hoy. Kept until the page is ready to listen. */
    private void opened(Intent intent) {
        Uri url = intent == null ? null : intent.getData();
        if (url == null || !"jeroglificos".equals(url.getScheme())) return;
        // Android hands over the same intent again when it rebuilds the screen.
        intent.setData(null);
        notifyListeners("open", new JSObject().put("screen", url.getHost()), true);
    }

    @PluginMethod
    public void load(PluginCall call) {
        queue.execute(() -> {
            JSObject saves = new JSObject();
            File[] files = folder.listFiles((dir, name) -> name.endsWith(SUFFIX));
            if (files != null) for (File file : files) {
                try {
                    String name = file.getName();
                    String key = Uri.decode(name.substring(0, name.length() - SUFFIX.length()));
                    saves.put(key, new String(new AtomicFile(file).readFully(), StandardCharsets.UTF_8));
                } catch (IOException ignored) {}
            }
            call.resolve(new JSObject().put("saves", saves));
        });
    }

    @PluginMethod
    public void save(PluginCall call) {
        String key = call.getString("key"), value = call.getString("value");
        if (key == null || value == null) {
            call.reject("Missing key or value");
            return;
        }
        queue.execute(() -> {
            folder.mkdirs();
            AtomicFile file = new AtomicFile(new File(folder, Uri.encode(key) + SUFFIX));
            FileOutputStream out = null;
            try {
                out = file.startWrite();
                out.write(value.getBytes(StandardCharsets.UTF_8));
                file.finishWrite(out);
                call.resolve();
            } catch (IOException error) {
                file.failWrite(out);
                call.reject(error.getMessage());
            }
        });
    }

    @PluginMethod
    public void daily(PluginCall call) {
        String day = call.getString("day"), status = call.getString("status");
        if (day == null || status == null) {
            call.reject("Missing day or status");
            return;
        }
        DailyState state = new DailyState(day, status, call.getInt("tries", 0), call.getInt("streak", 0), call.getString("lastWin"));
        if (state.save(getContext())) DailyWidget.refresh(getContext());
        call.resolve();
    }
}
