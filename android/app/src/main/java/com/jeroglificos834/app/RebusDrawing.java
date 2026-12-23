package com.jeroglificos834.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.Typeface;
import android.os.Build;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Draws a puzzle as a picture, because an Android widget cannot lay one out by itself. */
final class RebusDrawing {

    static final int INK = 0xFF182033, SUB = 0xFF46546B, HOT = 0xFFBD342B;

    private static Typeface emoji;
    private final float unit;

    /** @param unit size in pixels of an ordinary emoji. */
    private RebusDrawing(Context context, float unit) {
        this.unit = unit;
        if (emoji != null) return;
        emoji = Typeface.DEFAULT;
        // The game's own font has vector drawings, which Android reads since version 13.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) try {
            emoji = Typeface.createFromAsset(context.getAssets(), "public/emoji.ttf");
        } catch (RuntimeException ignored) {}
    }

    static Bitmap draw(Context context, JSONObject scene, float unit) throws JSONException {
        Piece all = new RebusDrawing(context, unit).scene(scene);
        Bitmap picture = Bitmap.createBitmap((int) Math.ceil(all.width) + 2, (int) Math.ceil(all.height) + 2, Bitmap.Config.ARGB_8888);
        all.draw(new Canvas(picture), 1, 1);
        return picture;
    }

    /* ---------- Layout ---------- */
    private abstract static class Piece {

        float width, height;

        abstract void draw(Canvas canvas, float x, float y);
    }

    /** Pieces one after another, centred across. */
    private static Piece line(List<Piece> pieces, float gap, boolean across) {
        Piece line = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                for (Piece piece : pieces) {
                    if (across) {
                        piece.draw(canvas, x, y + (height - piece.height) / 2);
                        x += piece.width + gap;
                    } else {
                        piece.draw(canvas, x + (width - piece.width) / 2, y);
                        y += piece.height + gap;
                    }
                }
            }
        };
        float length = gap * Math.max(0, pieces.size() - 1), breadth = 0;
        for (Piece piece : pieces) {
            length += across ? piece.width : piece.height;
            breadth = Math.max(breadth, across ? piece.height : piece.width);
        }
        line.width = across ? length : breadth;
        line.height = across ? breadth : length;
        return line;
    }

    private Piece scene(JSONObject scene) throws JSONException {
        JSONArray bottom = scene.optJSONArray("bottomTokens");
        boolean inside = "inside".equals(scene.optString("layout")) && bottom != null;
        List<Piece> top = new ArrayList<>();
        JSONArray tokens = scene.getJSONArray("tokens");
        for (int i = 0; i < tokens.length(); i++) {
            boolean holds = inside && i == scene.optInt("containerIndex", 0);
            top.add(token(tokens.getJSONObject(i), unit, holds ? bottom : null));
        }
        List<Piece> rows = new ArrayList<>();
        rows.add(line(top, unit * 0.14f, true));
        if (!inside && bottom != null && bottom.length() > 0) {
            Piece below = line(all(bottom, unit), unit * 0.14f, true);
            rows.add(scene.optBoolean("divider") ? ruled(below, rows.get(0).width) : below);
        }
        return line(rows, unit * 0.1f, false);
    }

    private List<Piece> all(JSONArray tokens, float unit) throws JSONException {
        List<Piece> pieces = new ArrayList<>();
        for (int i = 0; i < tokens.length(); i++) pieces.add(token(tokens.getJSONObject(i), unit, null));
        return pieces;
    }

    private Piece ruled(Piece below, float least) {
        Piece ruled = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                canvas.drawRect(x, y, x + width, y + Math.max(2, unit * 0.035f), fill(INK));
                below.draw(canvas, x + (width - below.width) / 2, y + height - below.height);
            }
        };
        ruled.width = Math.max(least, below.width);
        ruled.height = below.height + unit * 0.1f;
        return ruled;
    }

    /* ---------- One token ---------- */
    private Piece token(JSONObject token, float unit, JSONArray inner) throws JSONException {
        String kind = token.optString("kind", "emoji"), content = token.getString("content");
        float size = unit * scale(token.optString("size"), kind);
        if (inner != null) size *= "text".equals(kind) ? 1 : 1.35f;
        Piece glyph;
        if (content.equals("□")) glyph = blank(size);
        else if (kind.equals("badge")) glyph = card(content, size);
        else if (token.has("crop")) glyph = part(content, size, token.getJSONArray("crop"), token.optBoolean("ghost"));
        else glyph = text(content, paint(kind, size, token.optBoolean("accent")));

        boolean flip = token.optBoolean("flipX"), strike = token.optBoolean("strike");
        float turn = (float) token.optDouble("rotate", 0);
        List<Piece> inside = inner == null ? List.of() : all(inner, size * 0.4f);
        Piece within = line(inside, size * 0.03f, true);
        String inset = token.optString("inset");
        Piece whole = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                float cx = x + width / 2, cy = y + height / 2;
                canvas.save();
                canvas.rotate(turn, cx, cy);
                if (flip) canvas.scale(-1, 1, cx, cy);
                glyph.draw(canvas, x, y);
                canvas.restore();
                if (strike) {
                    float half = Math.max(2, width * 0.03f);
                    canvas.save();
                    canvas.rotate(-20, cx, cy);
                    canvas.drawRoundRect(x - width * 0.06f, cy - half, x + width * 1.06f, cy + half, half, half, fill(HOT));
                    canvas.restore();
                }
                if (!inset.isEmpty()) sticker(canvas, text(inset, paint("text", height * 0.32f, false)), cx, cy);
                if (!inside.isEmpty()) sticker(canvas, within, cx, cy);
            }
        };
        whole.width = glyph.width;
        whole.height = glyph.height;

        List<Piece> stack = new ArrayList<>(List.of(whole));
        if (flip) stack.add(text("←", paint("text", size * 0.3f, true)));
        String sub = token.optString("sub");
        if (!sub.isEmpty()) {
            Paint small = paint("text", unit * 0.2f, false);
            small.setColor(SUB);
            stack.add(text(sub, small));
        }
        return stack.size() == 1 ? whole : line(stack, unit * 0.03f, false);
    }

    private static float scale(String size, String kind) {
        switch (size) {
            case "sm": return 0.38f;
            case "md": return 0.5f;
            case "lg": return 0.9f;
            case "xl": return 1.12f;
            case "xxl": return 1.45f;
            default: return kind.equals("operator") ? 0.6f : kind.equals("emoji") ? 1 : 0.74f;
        }
    }

    private static Paint fill(int color) {
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(color);
        return paint;
    }

    private static Paint paint(String kind, float size, boolean accent) {
        Paint paint = fill(accent ? HOT : kind.equals("operator") ? SUB : INK);
        paint.setTextSize(size);
        paint.setFilterBitmap(true);
        if (kind.equals("emoji")) paint.setTypeface(emoji);
        else if (kind.equals("operator")) paint.setTypeface(Typeface.create("sans-serif-light", Typeface.NORMAL));
        else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) paint.setTypeface(Typeface.create(Typeface.DEFAULT, 650, false));
        else paint.setTypeface(Typeface.DEFAULT_BOLD);
        return paint;
    }

    private static Piece blank(float size) {
        Piece blank = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {}
        };
        blank.width = blank.height = size;
        return blank;
    }

    private static Piece text(String content, Paint paint) {
        Paint.FontMetrics font = paint.getFontMetrics();
        Piece text = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                canvas.drawText(content, x, y - font.ascent, paint);
            }
        };
        text.width = paint.measureText(content);
        text.height = font.descent - font.ascent;
        return text;
    }

    /** A playing card. */
    private static Piece card(String content, float size) {
        Paint paint = paint("text", size * 0.7f, content.contains("♥") || content.contains("♦"));
        paint.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        Piece text = text(content, paint);
        Piece card = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                float corner = size * 0.12f, line = Math.max(1, size * 0.02f);
                Paint edge = fill(0x4D182033);
                edge.setStyle(Paint.Style.STROKE);
                edge.setStrokeWidth(line);
                canvas.drawRoundRect(x, y, x + width, y + height, corner, corner, fill(Color.WHITE));
                canvas.drawRoundRect(x + line / 2, y + line / 2, x + width - line / 2, y + height - line / 2, corner, corner, edge);
                text.draw(canvas, x + (width - text.width) / 2, y + (height - text.height) / 2);
            }
        };
        card.width = text.width + size * 0.24f;
        card.height = text.height + size * 0.2f;
        return card;
    }

    /** Part of an emoji. Same box as the web: the drawing is about 1 wide inside 1.2. */
    private static Piece part(String content, float size, JSONArray crop, boolean ghost) throws JSONException {
        Piece emoji = text(content, paint("emoji", size, false));
        float from = (float) crop.getDouble(0) / 100 * size, to = (float) crop.getDouble(1) / 100 * size, edge = size * 0.1f;
        float start = from > 0 ? from + edge : 0, end = to < size ? to + edge : size * 1.2f;
        float inset = (size * 1.2f - emoji.width) / 2;
        Piece part = new Piece() {
            @Override
            void draw(Canvas canvas, float x, float y) {
                float left = ghost ? x : x - start;
                if (ghost) {
                    ColorMatrix grey = new ColorMatrix();
                    grey.setSaturation(0);
                    Paint faint = new Paint();
                    faint.setColorFilter(new ColorMatrixColorFilter(grey));
                    faint.setAlpha(41);
                    canvas.saveLayer(x, y, x + width, y + height, faint);
                    emoji.draw(canvas, left + inset, y);
                    canvas.restore();
                }
                canvas.save();
                canvas.clipRect(left + start, y, left + end, y + height);
                emoji.draw(canvas, left + inset, y);
                canvas.restore();
            }
        };
        part.width = ghost ? size * 1.2f : end - start;
        part.height = emoji.height;
        return part;
    }

    /** A drawing inside another is cut out like a sticker, so both can be read. */
    private static void sticker(Canvas canvas, Piece piece, float cx, float cy) {
        if (piece.width < 1 || piece.height < 1) return;
        float line = Math.max(1.5f, piece.height * 0.035f);
        int edge = (int) Math.ceil(line);
        Bitmap cut = Bitmap.createBitmap(
            (int) Math.ceil(piece.width) + edge * 2,
            (int) Math.ceil(piece.height) + edge * 2,
            Bitmap.Config.ARGB_8888
        );
        piece.draw(new Canvas(cut), edge, edge);
        float x = cx - cut.getWidth() / 2f, y = cy - cut.getHeight() / 2f;
        Paint white = new Paint(Paint.FILTER_BITMAP_FLAG);
        white.setColorFilter(new PorterDuffColorFilter(Color.WHITE, PorterDuff.Mode.SRC_IN));
        for (int i = 0; i < 12; i++) {
            double angle = Math.PI * i / 6;
            canvas.drawBitmap(cut, x + (float) Math.cos(angle) * line, y + (float) Math.sin(angle) * line, white);
        }
        canvas.drawBitmap(cut, x, y, new Paint(Paint.FILTER_BITMAP_FLAG));
    }
}
