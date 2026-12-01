package com.margelo.nitro.app.device

import android.app.Activity
import android.app.Application
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

class HybridDevice : HybridDeviceSpec() {
  private val context = AndroidHost.context.applicationContext
  private val main = Handler(Looper.getMainLooper())
  private val appStateListeners = mutableSetOf<Callback<(AppStateStatus) -> Unit>>()
  private val networkListeners = mutableSetOf<Callback<(NetworkState) -> Unit>>()
  private val connectivity = context.getSystemService(ConnectivityManager::class.java)
  private var appState = AppStateStatus.ACTIVE
  private var networkState = currentNetworkState()
  private var resumedActivities = 0

  private val lifecycle = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityResumed(activity: Activity) {
      resumedActivities++
      setAppState(AppStateStatus.ACTIVE)
    }

    override fun onActivityPaused(activity: Activity) {
      resumedActivities--
      if (resumedActivities == 0) setAppState(AppStateStatus.INACTIVE)
    }

    override fun onActivityStopped(activity: Activity) {
      if (resumedActivities == 0) setAppState(AppStateStatus.BACKGROUND)
    }

    override fun onActivityCreated(activity: Activity, state: Bundle?) = Unit
    override fun onActivityStarted(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit
    override fun onActivityDestroyed(activity: Activity) = Unit
  }

  private val networkCallback = object : ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: Network) {
      publishNetworkState()
    }

    override fun onLost(network: Network) {
      publishNetworkState()
    }

    override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
      publishNetworkState()
    }
  }

  init {
    (context as Application).registerActivityLifecycleCallbacks(lifecycle)
    connectivity.registerDefaultNetworkCallback(networkCallback)
  }

  override fun dispose() {
    (context as Application).unregisterActivityLifecycleCallbacks(lifecycle)
    connectivity.unregisterNetworkCallback(networkCallback)
    super.dispose()
  }

  override val modelName: String = Build.MODEL
  override val osVersion: String = Build.VERSION.RELEASE
  override val isTablet: Boolean = context.resources.configuration.smallestScreenWidthDp >= 600
  override val appVersion: String = packageInfo().versionName ?: ""
  override val buildNumber: String =
    if (Build.VERSION.SDK_INT >= 28) packageInfo().longVersionCode.toString() else @Suppress("DEPRECATION") packageInfo().versionCode.toString()

  override val preferredLocales: Array<String>
    get() {
      val locales = context.resources.configuration.locales
      return Array(locales.size()) { index -> locales[index].toLanguageTag() }
    }

  override fun getAppState() = appState

  override fun addOnAppStateChangedListener(listener: Callback<(AppStateStatus) -> Unit>): ListenerSubscription {
    appStateListeners.add(listener)
    return ListenerSubscription(Callback.native { appStateListeners.remove(listener); Unit })
  }

  override fun getNetworkState() = networkState

  override fun addOnNetworkStateChangedListener(listener: Callback<(NetworkState) -> Unit>): ListenerSubscription {
    networkListeners.add(listener)
    return ListenerSubscription(Callback.native { networkListeners.remove(listener); Unit })
  }

  private fun setAppState(state: AppStateStatus) {
    if (state == appState) return
    appState = state
    for (listener in appStateListeners.toList()) listener.callAndForget(state)
  }

  // Network callbacks arrive on a ConnectivityManager thread; listener state lives on the main Looper.
  private fun publishNetworkState() {
    main.post {
      val state = currentNetworkState()
      if (state == networkState) return@post
      networkState = state
      for (listener in networkListeners.toList()) listener.callAndForget(state)
    }
  }

  private fun currentNetworkState(): NetworkState {
    val capabilities = connectivity.getNetworkCapabilities(connectivity.activeNetwork)
      ?: return NetworkState(false, NetworkType.NONE)
    val type = when {
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> NetworkType.WIFI
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> NetworkType.CELLULAR
      capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> NetworkType.ETHERNET
      else -> NetworkType.OTHER
    }
    return NetworkState(capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET), type)
  }

  private fun packageInfo() = context.packageManager.getPackageInfo(context.packageName, 0)

  companion object : HybridDeviceSpec.Companion {
    override fun constructor() = HybridDevice()
  }
}
