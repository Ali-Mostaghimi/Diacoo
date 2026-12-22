package ir.diacooapp

import androidx.core.content.FileProvider

/** FileProvider remembers its folders for good, but every test gets new ones. */
fun resetFileProvider() {
    val cache = FileProvider::class.java.getDeclaredField("sCache").apply { isAccessible = true }.get(null)
    (cache as MutableMap<*, *>).clear()
}
