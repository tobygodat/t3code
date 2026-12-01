package com.margelo.nitro.app.filesystem

import android.util.Base64
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import java.io.IOException
import java.nio.file.Files
import java.nio.file.StandardCopyOption

class HybridFileSystem : HybridFileSystemSpec() {
  override val documentDirectory: String
    get() = AndroidHost.context.filesDir.absolutePath

  override val cacheDirectory: String
    get() = AndroidHost.context.cacheDir.absolutePath

  override fun info(path: String): FileInfo {
    val file = File(path)
    if (!file.exists()) return FileInfo(exists = false, isDirectory = false, size = 0.0)
    return FileInfo(exists = true, isDirectory = file.isDirectory, size = if (file.isDirectory) 0.0 else file.length().toDouble())
  }

  override fun readText(path: String): Promise<String> = Promise.parallel { File(path).readText() }

  override fun readBase64(path: String): Promise<String> = Promise.parallel {
    Base64.encodeToString(File(path).readBytes(), Base64.NO_WRAP)
  }

  override fun writeText(path: String, text: String) = File(path).writeText(text)

  override fun writeBase64(path: String, base64: String) = File(path).writeBytes(Base64.decode(base64, Base64.DEFAULT))

  override fun remove(path: String) {
    val file = File(path)
    if (file.exists() && !file.deleteRecursively()) throw IOException("Could not remove $path.")
  }

  override fun makeDirectory(path: String) {
    val directory = File(path)
    if (!directory.isDirectory && !directory.mkdirs()) throw IOException("Could not create $path.")
  }

  override fun list(path: String): Array<String> = File(path).list() ?: throw IOException("Could not list $path.")

  override fun copy(from: String, to: String) {
    File(from).copyRecursively(File(to))
  }

  override fun move(from: String, to: String) {
    Files.move(File(from).toPath(), File(to).toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE)
  }

  companion object : HybridFileSystemSpec.Companion {
    override fun constructor() = HybridFileSystem()
  }
}
