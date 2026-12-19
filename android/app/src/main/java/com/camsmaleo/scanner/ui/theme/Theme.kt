package com.camsmaleo.scanner.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val DarkHybridColorScheme = darkColorScheme(
    primary = TealAccent,
    onPrimary = DarkBackground,
    secondary = MaleoCrestOrange,
    background = DarkBackground,
    onBackground = TextPrimaryDark,
    surface = DarkSurface,
    onSurface = TextPrimaryDark,
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = TextSecondaryDark,
    outline = DividerDark
)

private val LightColorScheme = lightColorScheme(
    primary = TealDark,
    onPrimary = LightSurface,
    secondary = MaleoCrestOrange,
    background = LightBackground,
    onBackground = TextPrimaryLight,
    surface = LightSurface,
    onSurface = TextPrimaryLight,
    surfaceVariant = LightSurfaceVariant,
    onSurfaceVariant = TextSecondaryLight,
    outline = DividerLight
)

@Composable
fun CamsmaleoTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkHybridColorScheme else LightColorScheme
    MaterialTheme(
        colorScheme = colorScheme,
        typography = CamsmaleoTypography,
        content = content
    )
}
