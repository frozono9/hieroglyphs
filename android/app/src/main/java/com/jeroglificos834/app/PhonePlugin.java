package com.jeroglificos834.app;

import android.view.ViewTreeObserver;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What an Android phone has and an iPhone does not. */
@CapacitorPlugin(name = "Phone")
public class PhonePlugin extends Plugin {

    /**
     * The back button or gesture goes back inside the game. On the first screen the game
     * lets go of it, so Android leaves the app with its own animation.
     */
    private final OnBackPressedCallback back = new OnBackPressedCallback(false) {
        @Override
        public void handleOnBackPressed() {
            notifyListeners("back", new JSObject());
        }
    };

    @Override
    public void load() {
        getActivity().getOnBackPressedDispatcher().addCallback(getActivity(), back);
    }

    @PluginMethod
    public void catchBack(PluginCall call) {
        boolean inside = Boolean.TRUE.equals(call.getBoolean("inside", false));
        getActivity().runOnUiThread(() -> {
            back.setEnabled(inside);
            call.resolve();
        });
    }

    /**
     * Android only opens the keyboard by itself after a tap on the page. Not when the
     * player comes back from an ad, from the widget or with the back button.
     */
    @PluginMethod
    public void openKeyboard(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            WebView page = getBridge().getWebView();
            if (page.hasWindowFocus()) {
                show(page);
            } else {
                // An ad is still leaving the screen.
                ViewTreeObserver tree = page.getViewTreeObserver();
                tree.addOnWindowFocusChangeListener(
                    new ViewTreeObserver.OnWindowFocusChangeListener() {
                        @Override
                        public void onWindowFocusChanged(boolean focused) {
                            if (!focused) return;
                            page.getViewTreeObserver().removeOnWindowFocusChangeListener(this);
                            page.post(() -> show(page));
                        }
                    }
                );
            }
            call.resolve();
        });
    }

    private void show(WebView page) {
        page.requestFocus();
        // The player may have moved on in the meantime.
        page.evaluateJavascript("!!document.activeElement?.matches('input')", typing -> {
            if ("true".equals(typing)) WindowCompat.getInsetsController(getActivity().getWindow(), page).show(WindowInsetsCompat.Type.ime());
        });
    }
}
