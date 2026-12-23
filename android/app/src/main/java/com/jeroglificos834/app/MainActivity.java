package com.jeroglificos834.app;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsAnimationCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.util.List;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GameStorePlugin.class);
        registerPlugin(AdFreePlugin.class);
        registerPlugin(PhonePlugin.class);
        super.onCreate(savedInstanceState);
        // With three buttons Android paints a grey band behind them. The game is all white.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getWindow().setNavigationBarContrastEnforced(false);
        announceKeyboard();
    }

    private boolean moving = false;
    private int covered = 0;

    /**
     * Android would shrink the page at once and leave a gap until the keyboard arrives.
     * Instead the page keeps its size and hears how much will be covered, and for how long
     * the keyboard moves, so the answer boxes travel with it. Same event as on the iPhone.
     */
    private void announceKeyboard() {
        // Before Android 11 the keyboard can only be measured if it resizes the window.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
        }
        View page = (View) getBridge().getWebView().getParent();
        ViewCompat.setWindowInsetsAnimationCallback(
            page,
            new WindowInsetsAnimationCompat.Callback(WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
                private boolean isKeyboard(WindowInsetsAnimationCompat animation) {
                    return (animation.getTypeMask() & WindowInsetsCompat.Type.ime()) != 0;
                }

                @Override
                public void onPrepare(@NonNull WindowInsetsAnimationCompat animation) {
                    if (isKeyboard(animation)) moving = true;
                }

                @NonNull
                @Override
                public WindowInsetsAnimationCompat.BoundsCompat onStart(
                    @NonNull WindowInsetsAnimationCompat animation,
                    @NonNull WindowInsetsAnimationCompat.BoundsCompat bounds
                ) {
                    if (isKeyboard(animation)) tell(animation.getDurationMillis());
                    return bounds;
                }

                @NonNull
                @Override
                public WindowInsetsCompat onProgress(
                    @NonNull WindowInsetsCompat insets,
                    @NonNull List<WindowInsetsAnimationCompat> running
                ) {
                    return insets;
                }

                @Override
                public void onEnd(@NonNull WindowInsetsAnimationCompat animation) {
                    if (isKeyboard(animation)) moving = false;
                }
            }
        );
        // An open keyboard can also change its height without an animation.
        page.getViewTreeObserver().addOnPreDrawListener(() -> {
            if (!moving) tell(0);
            return true;
        });
    }

    private void tell(long duration) {
        View window = getWindow().getDecorView();
        WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(window);
        if (insets == null) return;
        int now = 0;
        if (insets.isVisible(WindowInsetsCompat.Type.ime())) {
            now = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom;
            // Older WebViews stop above the navigation bar, which the keyboard also covers.
            if (window.getPaddingTop() > 0) {
                now -= insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()).bottom;
            }
        }
        now = Math.round(Math.max(0, now) / getResources().getDisplayMetrics().density);
        if (now == covered) return;
        covered = now;
        getBridge().triggerWindowJSEvent("nativeKeyboard", "{\"height\": " + now + ", \"duration\": " + duration + "}");
    }
}
