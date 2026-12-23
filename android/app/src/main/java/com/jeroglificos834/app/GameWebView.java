package com.jeroglificos834.app;

import android.content.Context;
import android.text.InputType;
import android.text.TextUtils;
import android.util.AttributeSet;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputConnectionWrapper;
import com.getcapacitor.CapacitorWebView;

/** Keeps the keyboard from suggesting words, which could give the answer away. */
public class GameWebView extends CapacitorWebView {

    public GameWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    @Override
    public InputConnection onCreateInputConnection(EditorInfo info) {
        InputConnection connection = super.onCreateInputConnection(info);
        // The answer is the only field with a "send" key. Google's keyboard ignores
        // the "no suggestions" flag and only obeys this kind of field.
        if (connection == null || (info.imeOptions & EditorInfo.IME_MASK_ACTION) != EditorInfo.IME_ACTION_SEND) return connection;
        info.inputType = InputType.TYPE_CLASS_TEXT
            | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS
            | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS;
        info.initialCapsMode = TextUtils.CAP_MODE_CHARACTERS;
        return new InputConnectionWrapper(connection, true) {
            // Always capitals, like the letters in the boxes.
            @Override
            public int getCursorCapsMode(int reqModes) {
                return TextUtils.CAP_MODE_CHARACTERS;
            }
        };
    }
}
