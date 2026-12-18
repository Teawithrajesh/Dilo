# kotlinx.serialization keeps its generated serializers.
-keepattributes *Annotation*, InnerClasses
-keep,includedescriptorclasses class com.dilowish.dreamlive.core.**$$serializer { *; }
-keepclassmembers class com.dilowish.dreamlive.core.** { *** Companion; kotlinx.serialization.KSerializer serializer(...); }
