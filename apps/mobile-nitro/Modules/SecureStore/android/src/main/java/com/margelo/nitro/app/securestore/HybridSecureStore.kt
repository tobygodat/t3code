package com.margelo.nitro.app.securestore

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.margelo.nitro.renderer.AndroidHost
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class HybridSecureStore : HybridSecureStoreSpec() {
  private val preferences = AndroidHost.context.getSharedPreferences("t3code_secure_store", Context.MODE_PRIVATE)

  override fun getItem(key: String): String? {
    val stored = preferences.getString(key, null) ?: return null
    val bytes = Base64.decode(stored, Base64.NO_WRAP)
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(128, bytes, 0, IV_LENGTH))
    return String(cipher.doFinal(bytes, IV_LENGTH, bytes.size - IV_LENGTH), Charsets.UTF_8)
  }

  override fun setItem(key: String, value: String) {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, secretKey())
    val encrypted = cipher.iv + cipher.doFinal(value.toByteArray(Charsets.UTF_8))
    check(preferences.edit().putString(key, Base64.encodeToString(encrypted, Base64.NO_WRAP)).commit()) { "Could not write secure item \"$key\"." }
  }

  override fun deleteItem(key: String) {
    preferences.edit().remove(key).commit()
  }

  companion object : HybridSecureStoreSpec.Companion {
    private const val ALIAS = "t3code_secure_store"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val IV_LENGTH = 12

    override fun constructor() = HybridSecureStore()

    @Synchronized
    private fun secretKey(): SecretKey {
      val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
      (keyStore.getKey(ALIAS, null) as? SecretKey)?.let { return it }
      val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
      generator.init(
        KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
          .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
          .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
          .build(),
      )
      return generator.generateKey()
    }
  }
}
